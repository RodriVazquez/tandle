import { Router } from "express";
import { z } from "zod";
import { requireOnboarded } from "../auth/guards.js";
import { db } from "../db.js";
import { AppError, validate } from "../lib/http.js";
import { serializeMessage, serializeSession } from "./serialize.js";

const sessionParams = z.object({ id: z.coerce.number().int().positive() });
const friendParams = z.object({ userId: z.coerce.number().int().positive() });

const notFound = () => new AppError(404, "NOT_FOUND", "No encontrado");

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

  // Historial con un amigo: hace falta un match (vigente o deshecho); sólo sesiones terminadas.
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
    const messages = rows.length > 0 ? await messagesOf(rows.map((row) => row.id)) : [];
    res.json({
      data: rows.map((row) => ({
        ...withPhase(row),
        durationSec: durationSec(row),
        messages: messages.filter((message) => message.sessionId === row.id),
      })),
    });
  });

  return router;
}
