import { readFileSync } from "node:fs";
import { z } from "zod";
import { config } from "../config.js";
import { db } from "../db.js";
import { AppError } from "../lib/http.js";
import { logger } from "../lib/logger.js";
import { localDay, nextLocalMidnight } from "../lib/time.js";
import { generateStructured } from "./gateway.js";

const TEMPLATE = readFileSync(new URL("./prompts/translate-system.txt", import.meta.url), "utf8");

// Todas las reservas de traducción pasan por este lock: los topes diario y global no se pisan.
const RESERVE_LOCK = 70_160;
const DAY_MS = 24 * 60 * 60 * 1000;

// Forma que tiene que devolver el modelo (JSON Schema para el proveedor, zod para validarla).
const OUTPUT_SCHEMA = {
  type: "object",
  properties: { translation: { type: "string" }, note: { type: "string" } },
  required: ["translation", "note"],
  additionalProperties: false,
};
const outputSchema = z.object({
  translation: z.string().trim().min(1).max(500),
  note: z.string().trim().max(400),
});

const unavailable = () =>
  new AppError(503, "AI_UNAVAILABLE", "La traducción no está disponible ahora");
const forbidden = () => new AppError(403, "FORBIDDEN", "No participás de esta sesión");
const messageNotFound = () => new AppError(404, "NOT_FOUND", "Mensaje no encontrado");

function limitReached(resetAt) {
  return new AppError(429, "LIMIT_REACHED", "Llegaste al límite de traducciones de hoy", {
    resetAt: resetAt.toISOString(),
  });
}

const dailyLimitOf = (user) =>
  user.plan === "plus" ? config.ai.dailyTranslationsPlus : config.ai.dailyTranslationsFree;

async function usedToday(executor, user, now) {
  const row = await executor("ai_usage")
    .where({ user_id: user.id, kind: "translation", local_day: localDay(now, user.timezone) })
    .count({ n: "*" })
    .first();
  return Number(row.n);
}

export async function translationStatus(user, now = new Date()) {
  const dailyLimit = dailyLimitOf(user);
  return {
    dailyLimit,
    remainingToday: Math.max(0, dailyLimit - (await usedToday(db, user, now))),
    resetAt: nextLocalMidnight(now, user.timezone).toISOString(),
  };
}

// Reserva un lugar del cupo antes de llamar al proveedor (dos pedidos a la vez no superan los
// topes). Si la llamada falla, la reserva se borra y no cuenta.
async function reserve(user, sessionId, now) {
  return db.transaction(async (trx) => {
    await trx.raw("select pg_advisory_xact_lock(?)", [RESERVE_LOCK]);
    if ((await usedToday(trx, user, now)) >= dailyLimitOf(user)) {
      throw limitReached(nextLocalMidnight(now, user.timezone));
    }
    const utcMidnight = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const global = await trx("ai_usage")
      .where({ kind: "translation" })
      .where("created_at", ">=", utcMidnight)
      .count({ n: "*" })
      .first();
    if (Number(global.n) >= config.ai.globalDailyTranslationCap) {
      throw limitReached(new Date(utcMidnight.getTime() + DAY_MS));
    }
    const inserted = await trx("ai_usage")
      .insert({
        user_id: user.id,
        session_id: sessionId,
        kind: "translation",
        local_day: localDay(now, user.timezone),
      })
      .returning("id");
    return inserted[0].id;
  });
}

// El contexto sale de la base (nunca del cliente): los últimos mensajes de texto de la sesión
// hasta el que se traduce, del más viejo al más nuevo.
async function buildRequest(user, session, message, text) {
  const [language, recent] = await Promise.all([
    db("languages").where({ code: user.native_language }).first("name_en"),
    db("session_messages")
      .where({ session_id: session.id, kind: "text" })
      .where("id", "<=", message.id)
      .orderBy("id", "desc")
      .limit(config.ai.translationContextMessages)
      .select("sender_id", "body"),
  ]);
  const fields = { nativeLanguageName: language?.name_en ?? user.native_language };
  const system = TEMPLATE.replace(/\[\[(\w+)\]\]/g, (match, key) => fields[key] ?? match);
  const chat = recent
    .reverse()
    .map((row) => `[${row.sender_id === user.id ? "Student" : "Partner"}] ${row.body}`)
    .join("\n");
  const content = [
    `Recent chat (oldest first):\n${chat}`,
    `Message the text comes from:\n${message.body}`,
    `Text to translate:\n${text}`,
  ].join("\n\n");
  return { system, messages: [{ role: "user", content }] };
}

// Orden fijo: participante → mensaje → texto dentro del mensaje → sin cliente → cupo. Ninguna de
// esas comprobaciones llama al proveedor. La sesión puede estar terminada: desde el historial con un
// amigo también se traducen los mensajes de sesiones pasadas (con el mismo cupo diario).
export async function translate(client, user, { sessionId, messageId, text }, now = new Date()) {
  const session = await db("tandem_sessions").where({ id: sessionId }).first();
  if (!session || ![session.inviter_id, session.invitee_id].includes(user.id)) {
    throw forbidden();
  }
  const message = await db("session_messages")
    .where({ id: messageId, session_id: sessionId, kind: "text" })
    .first();
  if (!message) {
    throw messageNotFound();
  }
  const phrase = text ?? message.body;
  if (!message.body.toLowerCase().includes(phrase.toLowerCase())) {
    throw new AppError(422, "VALIDATION_ERROR", "Datos inválidos", {
      text: ["El texto no está en el mensaje"],
    });
  }
  if (!client) {
    throw unavailable();
  }

  const usageId = await reserve(user, sessionId, now);
  let result;
  let output;
  try {
    result = await generateStructured(client, {
      ...(await buildRequest(user, session, message, phrase)),
      schema: OUTPUT_SCHEMA,
      maxTokens: config.ai.translationMaxTokens,
    });
    output = outputSchema.safeParse(result.data);
    if (!output.success) {
      throw unavailable();
    }
  } catch (err) {
    await db("ai_usage").where({ id: usageId }).delete();
    throw err;
  }
  await db("ai_usage")
    .where({ id: usageId })
    .update({ input_tokens: result.inputTokens, output_tokens: result.outputTokens });
  logger.info("ai_usage", {
    kind: "translation",
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
  });
  return {
    text: phrase,
    translation: output.data.translation,
    note: output.data.note,
    usage: await translationStatus(user, now),
  };
}
