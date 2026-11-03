import { Router } from "express";
import { z } from "zod";
import { requireOnboarded } from "../auth/guards.js";
import { config } from "../config.js";
import { db } from "../db.js";
import { AppError, validate } from "../lib/http.js";
import { absoluteUploadPath, audioExtension, saveUpload, voiceUpload } from "../lib/uploads.js";
import { serializeMessage, serializeSession } from "./serialize.js";

const sessionParams = z.object({ id: z.coerce.number().int().positive() });
const friendParams = z.object({ userId: z.coerce.number().int().positive() });
const voiceParams = z.object({
  id: z.coerce.number().int().positive(),
  messageId: z.coerce.number().int().positive(),
});
const voiceBody = z.object({
  durationMs: z.coerce.number().int().min(1).max(config.uploads.maxVoiceMs),
});

const notFound = () => new AppError(404, "NOT_FOUND", "No encontrado");
const forbidden = () => new AppError(403, "FORBIDDEN", "No participás de esta sesión");

// Sesión con los idiomas nativos de los dos participantes (para saber quién ayuda en cada fase).
function sessionsQuery() {
  return db("tandem_sessions as s")
    .join("users as inviter", "inviter.id", "s.inviter_id")
    .join("users as invitee", "invitee.id", "s.invitee_id")
    .select(
      "s.*",
      "inviter.native_language as inviter_native",
      "invitee.native_language as invitee_native",
    );
}

// Fuera del motor la fase se deduce del reloj: después de phase_switch_at es la 2.
function withPhase(row, now = Date.now()) {
  const phase = now >= new Date(row.phase_switch_at).getTime() ? 2 : 1;
  const language = phase === 1 ? row.first_language : row.second_language;
  const helperId =
    row.inviter_native === language
      ? row.inviter_id
      : row.invitee_native === language
        ? row.invitee_id
        : null;
  return serializeSession(row, { phase, helperId });
}

// Videollamadas de esas sesiones, para que el historial muestre sus avisos ("La videollamada
// finalizó", "Ana rechazó la videollamada"…) en su lugar. Sólo metadatos: nunca hay medios guardados.
async function callsOf(sessionIds) {
  const rows = await db("video_calls")
    .whereIn("session_id", sessionIds)
    .whereNot("status", "pending")
    .orderBy([
      { column: "created_at", order: "asc" },
      { column: "id", order: "asc" },
    ])
    .select("id", "session_id", "proposer_id", "status", "end_reason", "created_at", "ended_at");
  return rows.map((row) => ({
    id: row.id,
    sessionId: row.session_id,
    proposerId: row.proposer_id,
    status: row.status,
    endReason: row.end_reason,
    at: new Date(row.ended_at ?? row.created_at).toISOString(),
  }));
}

async function messagesOf(sessionIds) {
  const rows = await db("session_messages as m")
    .join("users as u", "u.id", "m.sender_id")
    .whereIn("m.session_id", sessionIds)
    .orderBy([
      { column: "m.created_at", order: "asc" },
      { column: "m.id", order: "asc" },
    ])
    .select("m.*", "u.display_name as sender_name");
  return rows.map(serializeMessage);
}

const durationSec = (row) => Math.round((new Date(row.ended_at) - new Date(row.started_at)) / 1000);

export function createSessionsRouter() {
  const router = Router();

  // Sólo participantes; para cualquier otro la sesión no existe (404, nunca 403).
  router.get("/sessions/:id", requireOnboarded, async (req, res) => {
    const { id } = validate(sessionParams, req.params);
    const me = req.user.id;
    const row = await sessionsQuery().where("s.id", id).first();
    if (!row || (row.inviter_id !== me && row.invitee_id !== me)) {
      throw notFound();
    }
    res.json({ data: { session: withPhase(row), messages: await messagesOf([row.id]) } });
  });

  // Historial con un amigo: hace falta un match (vigente o deshecho); sólo sesiones terminadas, con
  // sus mensajes y sus videollamadas (para los avisos).
  router.get("/friends/:userId/sessions", requireOnboarded, async (req, res) => {
    const { userId } = validate(friendParams, req.params);
    const me = req.user.id;
    const match = await db("matches")
      .where({ user_a_id: Math.min(me, userId), user_b_id: Math.max(me, userId) })
      .first();
    if (!match || userId === me) {
      throw notFound();
    }
    const rows = await sessionsQuery()
      .whereNotNull("s.ended_at")
      .where((pair) =>
        pair
          .where({ "s.inviter_id": me, "s.invitee_id": userId })
          .orWhere({ "s.inviter_id": userId, "s.invitee_id": me }),
      )
      .orderBy([
        { column: "s.started_at", order: "desc" },
        { column: "s.id", order: "desc" },
      ]);
    const ids = rows.map((row) => row.id);
    const [messages, calls] =
      rows.length > 0 ? await Promise.all([messagesOf(ids), callsOf(ids)]) : [[], []];
    res.json({
      data: rows.map((row) => ({
        ...withPhase(row),
        durationSec: durationSec(row),
        messages: messages.filter((message) => message.sessionId === row.id),
        calls: calls.filter((call) => call.sessionId === row.id),
      })),
    });
  });

  // Notas de voz: sólo participantes de una sesión abierta (desde el primer minuto, no hace falta
  // extenderla). Se valida antes de recibir el archivo, así una subida que se va a rechazar no
  // llega a leerse.
  async function voiceSessionGuard(req, _res, next) {
    const { id } = validate(sessionParams, req.params);
    const row = await db("tandem_sessions").where({ id }).first();
    if (!row || ![row.inviter_id, row.invitee_id].includes(req.user.id)) {
      throw forbidden();
    }
    if (row.ended_at) {
      throw new AppError(403, "VOICE_LOCKED", "La sesión ya terminó");
    }
    req.voiceSession = row;
    next();
  }

  router.post(
    "/sessions/:id/voice",
    requireOnboarded,
    voiceSessionGuard,
    voiceUpload,
    async (req, res) => {
      if (!req.file) {
        throw new AppError(422, "VALIDATION_ERROR", "Datos inválidos", {
          audio: ["Falta el audio"],
        });
      }
      const extension = audioExtension(req.file.mimetype);
      if (!extension) {
        throw new AppError(415, "UNSUPPORTED_MEDIA", "El audio debe ser webm, ogg o mp4");
      }
      const { durationMs } = validate(voiceBody, req.body);
      const session = req.voiceSession;
      const audioPath = await saveUpload("voice", req.file.buffer, extension);
      const inserted = await db("session_messages")
        .insert({
          session_id: session.id,
          sender_id: req.user.id,
          kind: "voice",
          audio_path: audioPath,
          audio_mime: req.file.mimetype.split(";")[0].trim().toLowerCase(),
          audio_duration_ms: durationMs,
        })
        .returning("*");
      const message = serializeMessage(inserted[0]);
      req.app.locals.realtime?.io.to(`session:${session.id}`).emit("session:message", { message });
      res.status(201).json({ data: { message } });
    },
  );

  router.get("/sessions/:id/voice/:messageId", requireOnboarded, async (req, res) => {
    const { id, messageId } = validate(voiceParams, req.params);
    const session = await db("tandem_sessions").where({ id }).first();
    if (!session || ![session.inviter_id, session.invitee_id].includes(req.user.id)) {
      throw forbidden();
    }
    const message = await db("session_messages")
      .where({ id: messageId, session_id: id, kind: "voice" })
      .first();
    if (!message) {
      throw notFound();
    }
    res.type(message.audio_mime);
    res.set("Cache-Control", "private, max-age=300");
    res.sendFile(absoluteUploadPath(message.audio_path));
  });

  return router;
}
