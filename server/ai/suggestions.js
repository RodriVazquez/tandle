import { readFileSync } from "node:fs";
import { z } from "zod";
import { config } from "../config.js";
import { db } from "../db.js";
import { AppError } from "../lib/http.js";
import { logger } from "../lib/logger.js";
import { localDay } from "../lib/time.js";
import { generateStructured } from "./gateway.js";
import { pickQuestion } from "./question-bank.js";

const TEMPLATE = readFileSync(new URL("./prompts/suggest-system.txt", import.meta.url), "utf8");

// Todas las reservas de sugerencias pasan por este lock: los topes por sesión y global no se pisan.
const RESERVE_LOCK = 70_170;

// Forma que tiene que devolver el modelo (JSON Schema para el proveedor, zod para validarla).
const OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    question: { type: "string" },
    keywords: {
      type: "array",
      items: {
        type: "object",
        properties: { word: { type: "string" }, translation: { type: "string" } },
        required: ["word", "translation"],
        additionalProperties: false,
      },
    },
  },
  required: ["question", "keywords"],
  additionalProperties: false,
};
const outputSchema = z.object({
  question: z.string().trim().min(1).max(300),
  keywords: z
    .array(
      z.object({
        word: z.string().trim().min(1).max(60),
        translation: z.string().trim().min(1).max(80),
      }),
    )
    .max(6),
});

const forbidden = () => new AppError(403, "FORBIDDEN", "No participás de esta sesión");
const ended = () => new AppError(409, "SESSION_ENDED", "La sesión ya terminó");

const perSessionLimitOf = (user) =>
  user.plan === "plus" ? config.ai.sessionSuggestionsPlus : config.ai.sessionSuggestionsFree;

async function usedInSession(executor, userId, sessionId) {
  const row = await executor("ai_usage")
    .where({ user_id: userId, session_id: sessionId, kind: "suggestion" })
    .count({ n: "*" })
    .first();
  return Number(row.n);
}

async function participantSession(user, sessionId) {
  const session = await db("tandem_sessions").where({ id: sessionId }).first();
  if (!session || ![session.inviter_id, session.invitee_id].includes(user.id)) {
    throw forbidden();
  }
  return session;
}

export async function suggestionStatus(user, sessionId) {
  await participantSession(user, sessionId);
  const limit = perSessionLimitOf(user);
  const used = await usedInSession(db, user.id, sessionId);
  return { limit, used, remaining: Math.max(0, limit - used) };
}

// Idioma activo: el mismo reloj que el motor (primera mitad, después la segunda).
const activeLanguage = (session, now) =>
  now >= new Date(session.phase_switch_at) ? session.second_language : session.first_language;

// Reserva un lugar antes de llamar al proveedor. null si el tope global del día ya se alcanzó
// (entonces se usa el banco sin descontar). Lanza LIMIT_REACHED si se acabó el cupo de la sesión.
async function reserve(user, session, now) {
  return db.transaction(async (trx) => {
    await trx.raw("select pg_advisory_xact_lock(?)", [RESERVE_LOCK]);
    const limit = perSessionLimitOf(user);
    if ((await usedInSession(trx, user.id, session.id)) >= limit) {
      throw new AppError(429, "LIMIT_REACHED", "Ya usaste las sugerencias de esta sesión", {
        limit,
      });
    }
    const utcMidnight = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const global = await trx("ai_usage")
      .where({ kind: "suggestion" })
      .where("created_at", ">=", utcMidnight)
      .count({ n: "*" })
      .first();
    if (Number(global.n) >= config.ai.globalDailySuggestionCap) {
      return null;
    }
    const inserted = await trx("ai_usage")
      .insert({
        user_id: user.id,
        session_id: session.id,
        kind: "suggestion",
        local_day: localDay(now, user.timezone),
      })
      .returning("id");
    return inserted[0].id;
  });
}

async function participantsOf(session) {
  const users = await db("users").whereIn("id", [session.inviter_id, session.invitee_id]);
  return users;
}

// Respaldo sin IA: una pregunta del banco para el aprendiz del idioma activo, sin palabras clave.
async function fromBank(user, session, language) {
  const users = await participantsOf(session);
  const learner = users.find((row) => row.native_language !== language) ?? users[0];
  const helper = users.find((row) => row.id !== learner.id) ?? users[0];
  const question = await pickQuestion({
    matchId: session.match_id,
    language,
    level: learner.level ?? "beginner",
    helperId: helper.id,
    learnerId: learner.id,
  });
  if (!question) {
    return null;
  }
  await db("session_suggestions").insert({
    session_id: session.id,
    match_id: session.match_id,
    question_id: question.id,
    helper_id: user.id,
  });
  return { text: question.text, keywords: [], language, source: "bank" };
}

async function buildRequest(session, language) {
  const users = await participantsOf(session);
  const learner = users.find((row) => row.native_language !== language) ?? users[0];
  const translationLanguage =
    language === session.first_language ? session.second_language : session.first_language;
  const [languages, interests, recent] = await Promise.all([
    db("languages").whereIn("code", [language, translationLanguage]),
    db.raw(
      `select i.name_en from interests i
       where i.id in (select interest_id from user_interests where user_id = ?
                      intersect
                      select interest_id from user_interests where user_id = ?)
       order by i.id`,
      [session.inviter_id, session.invitee_id],
    ),
    db("session_messages")
      .where({ session_id: session.id, kind: "text" })
      .orderBy("id", "desc")
      .limit(config.ai.suggestionContextMessages)
      .select("sender_id", "body"),
  ]);
  const nameOf = (code) => languages.find((row) => row.code === code)?.name_en ?? code;
  const shared = interests.rows.map((row) => row.name_en);
  const fields = {
    languageName: nameOf(language),
    translationLanguageName: nameOf(translationLanguage),
    level: learner.level ?? "beginner",
    interests: shared.length > 0 ? shared.join(", ") : "general topics",
  };
  const system = TEMPLATE.replace(/\[\[(\w+)\]\]/g, (match, key) => fields[key] ?? match);
  const chat = recent
    .reverse()
    .map((row) => `[${row.sender_id === session.inviter_id ? "A" : "B"}] ${row.body}`)
    .join("\n");
  const content = chat
    ? `Recent chat (oldest first):\n${chat}`
    : "The chat is still empty: they have not written anything yet.";
  return { system, messages: [{ role: "user", content }] };
}

// Pide una pregunta contextual con Haiku. Sin cliente, con el tope global alcanzado o si el
// proveedor falla, cae al banco de preguntas y no descuenta del cupo.
export async function requestSuggestion(client, user, { sessionId }, now = new Date()) {
  const session = await participantSession(user, sessionId);
  if (session.ended_at) {
    throw ended();
  }
  const language = activeLanguage(session, now);
  const status = async () => suggestionStatus(user, sessionId);
  const bank = async () => ({
    suggestion: await fromBank(user, session, language),
    usage: await status(),
  });

  if (!client) {
    return bank();
  }
  const usageId = await reserve(user, session, now);
  if (usageId === null) {
    return bank();
  }
  let result;
  let output;
  try {
    result = await generateStructured(client, {
      ...(await buildRequest(session, language)),
      schema: OUTPUT_SCHEMA,
      maxTokens: config.ai.suggestionMaxTokens,
    });
    output = outputSchema.safeParse(result.data);
  } catch (err) {
    if (!(err instanceof AppError)) {
      await db("ai_usage").where({ id: usageId }).delete();
      throw err;
    }
    output = null;
  }
  if (!output?.success) {
    await db("ai_usage").where({ id: usageId }).delete();
    return bank();
  }
  await db("ai_usage")
    .where({ id: usageId })
    .update({ input_tokens: result.inputTokens, output_tokens: result.outputTokens });
  logger.info("ai_usage", {
    kind: "suggestion",
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
  });
  return {
    suggestion: {
      text: output.data.question,
      keywords: output.data.keywords.slice(0, 3),
      language,
      source: "ai",
    },
    usage: await status(),
  };
}
