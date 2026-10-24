import { readFileSync } from "node:fs";
import { config } from "../config.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { AppError } from "../lib/http.js";
import { localDay, nextLocalMidnight } from "../lib/time.js";
import { generateTutorReply } from "./gateway.js";

const TEMPLATE = readFileSync(new URL("./prompts/tutor-system.txt", import.meta.url), "utf8");

// Texto fijo cuando el modelo declina o no devuelve nada, en el idioma que se practica.
export const REFUSAL_TEXT = {
  es: "Prefiero no hablar de eso. ¿Probamos con otro tema?",
  en: "I'd rather not talk about that. Shall we try another topic?",
};

// Todas las altas de sesión pasan por este lock: los topes diario y global no se pueden pisar.
const START_LOCK = 70_150;

const unavailable = () => new AppError(503, "AI_UNAVAILABLE", "El tutor no está disponible ahora");
const notFound = () => new AppError(404, "NOT_FOUND", "Sesión no encontrada");
const closed = () => new AppError(409, "AI_SESSION_CLOSED", "La sesión del tutor terminó");

function limitReached(resetAt) {
  return new AppError(429, "LIMIT_REACHED", "Llegaste al límite de sesiones del tutor", {
    resetAt: resetAt.toISOString(),
  });
}

const iso = (value) => (value ? new Date(value).toISOString() : null);

export function serializeAiSession(row) {
  const startedAt = new Date(row.started_at);
  return {
    id: row.id,
    startedAt: startedAt.toISOString(),
    endsAt: new Date(startedAt.getTime() + config.ai.sessionMaxSec * 1000).toISOString(),
    endedAt: iso(row.ended_at),
    endReason: row.end_reason,
    userMessageCount: row.user_message_count,
    maxUserMessages: config.ai.sessionMaxUserMsgs,
  };
}

const dailyLimitOf = (user) =>
  user.plan === "plus" ? config.ai.dailySessionsPlus : config.ai.dailySessionsFree;

async function usedToday(executor, user, now) {
  const row = await executor("ai_sessions")
    .where({ user_id: user.id, local_day: localDay(now, user.timezone) })
    .count({ n: "*" })
    .first();
  return Number(row.n);
}

export async function aiStatus(user, now = new Date()) {
  const dailyLimit = dailyLimitOf(user);
  const used = await usedToday(db, user, now);
  return {
    remainingToday: Math.max(0, dailyLimit - used),
    dailyLimit,
    resetAt: nextLocalMidnight(now, user.timezone).toISOString(),
  };
}

// Orden fijo: sin cliente → tope del usuario → tope global. Ninguno llama al proveedor.
export async function startSession(client, user, now = new Date()) {
  if (!client) {
    throw unavailable();
  }
  const row = await db.transaction(async (trx) => {
    await trx.raw("select pg_advisory_xact_lock(?)", [START_LOCK]);
    if ((await usedToday(trx, user, now)) >= dailyLimitOf(user)) {
      throw limitReached(nextLocalMidnight(now, user.timezone));
    }
    const utcMidnight = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const global = await trx("ai_sessions")
      .where("started_at", ">=", utcMidnight)
      .count({ n: "*" })
      .first();
    if (Number(global.n) >= config.ai.globalDailySessionCap) {
      throw limitReached(new Date(utcMidnight.getTime() + 24 * 60 * 60 * 1000));
    }
    const inserted = await trx("ai_sessions")
      .insert({ user_id: user.id, local_day: localDay(now, user.timezone), started_at: now })
      .returning("*");
    return inserted[0];
  });
  return serializeAiSession(row);
}

async function ownSession(user, aiSessionId) {
  const row = await db("ai_sessions").where({ id: aiSessionId, user_id: user.id }).first();
  if (!row) {
    throw notFound();
  }
  return row;
}

// Idempotente: sólo la primera llamada cierra y emite el evento.
export async function endSession(user, aiSessionId, reason) {
  const updated = await db("ai_sessions")
    .where({ id: aiSessionId, user_id: user.id })
    .whereNull("ended_at")
    .update({ ended_at: db.fn.now(), end_reason: reason })
    .returning("*");
  if (updated.length > 0) {
    const row = updated[0];
    events.emit(EVENTS.AI_SESSION_ENDED, {
      aiSessionId: row.id,
      userId: row.user_id,
      userMessageCount: row.user_message_count,
    });
    return serializeAiSession(row);
  }
  return serializeAiSession(await ownSession(user, aiSessionId));
}

async function buildSystemPrompt(user) {
  const [languages, interests] = await Promise.all([
    db("languages").whereIn("code", [user.native_language, user.learning_language]),
    db("user_interests as ui")
      .join("interests as i", "i.id", "ui.interest_id")
      .where("ui.user_id", user.id)
      .orderBy("i.id")
      .pluck("i.name_en"),
  ]);
  const nameOf = (code) => languages.find((row) => row.code === code)?.name_en ?? code;
  const fields = {
    displayName: user.display_name,
    nativeLanguageName: nameOf(user.native_language),
    learningLanguageName: nameOf(user.learning_language),
    level: user.level ?? "beginner",
    interests: interests.length > 0 ? interests.join(", ") : "general topics",
  };
  return TEMPLATE.replace(/\[\[(\w+)\]\]/g, (match, key) => fields[key] ?? match);
}

export async function sendMessage(client, user, aiSessionId, content, now = new Date()) {
  const session = await ownSession(user, aiSessionId);
  if (session.ended_at) {
    throw closed();
  }
  if (now.getTime() - new Date(session.started_at).getTime() >= config.ai.sessionMaxSec * 1000) {
    await endSession(user, aiSessionId, "time_limit");
    throw closed();
  }
  if (!client) {
    throw unavailable();
  }
  // Reserva el lugar del mensaje de forma atómica: dos envíos a la vez no superan el tope.
  const reserved = await db("ai_sessions")
    .where({ id: aiSessionId })
    .whereNull("ended_at")
    .where("user_message_count", "<", config.ai.sessionMaxUserMsgs)
    .increment("user_message_count", 1)
    .returning("*");
  if (reserved.length === 0) {
    await endSession(user, aiSessionId, "message_limit");
    throw closed();
  }
  const [userMessage] = await db("ai_messages")
    .insert({ ai_session_id: aiSessionId, role: "user", content })
    .returning("id");

  let result;
  try {
    const history = await db("ai_messages")
      .where({ ai_session_id: aiSessionId })
      .orderBy("id")
      .select("role", "content");
    result = await generateTutorReply(client, {
      system: await buildSystemPrompt(user),
      messages: history.map(({ role, content: text }) => ({ role, content: text })),
    });
  } catch (err) {
    // Si el proveedor falla, el mensaje no cuenta: se puede reintentar sin gastar el cupo.
    await db("ai_messages").where({ id: userMessage.id }).delete();
    await db("ai_sessions").where({ id: aiSessionId }).decrement("user_message_count", 1);
    throw err;
  }

  const declined = result.stopReason === "refusal" || !result.text.trim();
  const reply = declined ? (REFUSAL_TEXT[user.learning_language] ?? REFUSAL_TEXT.en) : result.text;
  await db("ai_messages").insert({
    ai_session_id: aiSessionId,
    role: "assistant",
    content: reply,
    input_tokens: result.inputTokens,
    output_tokens: result.outputTokens,
    stop_reason: result.stopReason,
  });
  await db("ai_sessions")
    .where({ id: aiSessionId })
    .increment({ input_tokens: result.inputTokens, output_tokens: result.outputTokens });

  const reachedLimit = reserved[0].user_message_count >= config.ai.sessionMaxUserMsgs;
  if (reachedLimit) {
    await endSession(user, aiSessionId, "message_limit");
  }
  return { reply, closed: reachedLimit };
}
