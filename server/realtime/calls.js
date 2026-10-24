import { z } from "zod";
import { serializePublicUser } from "../auth/guards.js";
import { videoConfig } from "../calls/config.js";
import { db } from "../db.js";
import { reply, replyError, safely } from "./safely.js";

const userRoom = (userId) => `user:${userId}`;
const OPEN = ["pending", "active"];

const sessionIdSchema = z.object({ sessionId: z.number().int().positive() });
const callIdSchema = z.object({ callId: z.number().int().positive() });
const respondSchema = callIdSchema.extend({ accept: z.boolean() });
const sdpSchema = callIdSchema.extend({ sdp: z.string().min(1).max(100000) });
const iceSchema = callIdSchema.extend({
  candidate: z.looseObject({ candidate: z.string().max(2000) }),
});
const hangupSchema = callIdSchema.extend({ reason: z.literal("failed").optional() });

// Error de un handler: se responde por ack con su código.
class CallError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

// Videollamada 1:1 dentro de una sesión tándem abierta. El servidor sólo reenvía señalización al
// otro participante: nunca recibe ni guarda audio o video. La base (video_calls) es la fuente de
// verdad de qué llamada está abierta; la memoria guarda sólo timers y la última propuesta por sesión.
// `getOpenSession(sessionId)` lo provee el motor de sesión: la sesión abierta en memoria o null.
export function createCallEngine({ io, getOpenSession }) {
  const expiryTimers = new Map(); // callId → timer de vencimiento de la propuesta
  const lastProposalAt = new Map(); // sessionId → ms de la última propuesta

  const otherOf = (call, userId) =>
    call.inviter_id === userId ? call.invitee_id : call.inviter_id;

  function clearExpiry(callId) {
    clearTimeout(expiryTimers.get(callId));
    expiryTimers.delete(callId);
  }

  // Llamada con los participantes de su sesión (inviter/invitee) y si la sesión sigue abierta.
  function callQuery() {
    return db("video_calls as vc")
      .join("tandem_sessions as s", "s.id", "vc.session_id")
      .select("vc.*", "s.inviter_id", "s.invitee_id", "s.ended_at as session_ended_at");
  }

  // Participante de una sesión abierta (para call:propose).
  async function checkSession(userId, sessionId) {
    const open = getOpenSession(sessionId);
    if (open) {
      if (!open.participants.includes(userId)) {
        throw new CallError("NOT_PARTICIPANT");
      }
      return open;
    }
    const row = await db("tandem_sessions").where({ id: sessionId }).first();
    const isParticipant = row && [row.inviter_id, row.invitee_id].includes(userId);
    throw new CallError(isParticipant ? "SESSION_ENDED" : "NOT_PARTICIPANT");
  }

  // Participante de la sesión de esa llamada, con la sesión abierta (para todo evento con callId).
  async function checkCall(userId, callId) {
    const call = await callQuery().where("vc.id", callId).first();
    if (!call) {
      throw new CallError("CALL_NOT_FOUND");
    }
    if (call.inviter_id !== userId && call.invitee_id !== userId) {
      throw new CallError("NOT_PARTICIPANT");
    }
    if (call.session_ended_at || !getOpenSession(call.session_id)) {
      throw new CallError("SESSION_ENDED");
    }
    return call;
  }

  async function expire(callId) {
    expiryTimers.delete(callId);
    const call = await callQuery().where("vc.id", callId).first();
    const updated = await db("video_calls")
      .where({ id: callId, status: "pending" })
      .update({ status: "expired", ended_at: db.fn.now() });
    if (updated && call) {
      io.to(userRoom(call.inviter_id))
        .to(userRoom(call.invitee_id))
        .emit("call:expired", { callId });
    }
  }

  // Idempotente: una activa pasa a ended, una pendiente a cancelled; una cerrada no cambia.
  async function endCall(callId, reason) {
    clearExpiry(callId);
    const call = await callQuery().where("vc.id", callId).first();
    if (!call || !OPEN.includes(call.status)) {
      return false;
    }
    const status = call.status === "active" ? "ended" : "cancelled";
    const updated = await db("video_calls")
      .where({ id: callId, status: call.status })
      .update({ status, ended_at: db.fn.now(), end_reason: reason });
    if (!updated) {
      return false;
    }
    io.to(userRoom(call.inviter_id))
      .to(userRoom(call.invitee_id))
      .emit("call:ended", { callId, reason });
    return true;
  }

  async function openCallIds(builder) {
    const rows = await builder(
      db("video_calls as vc").join("tandem_sessions as s", "s.id", "vc.session_id"),
    )
      .whereIn("vc.status", OPEN)
      .select("vc.id");
    return rows.map((row) => row.id);
  }

  async function endForSession(sessionId) {
    for (const id of await openCallIds((query) => query.where("vc.session_id", sessionId))) {
      await endCall(id, "session_ended");
    }
  }

  async function onLastSocketDisconnected(userId) {
    const ids = await openCallIds((query) =>
      query
        .whereNull("s.ended_at")
        .where((pair) => pair.where("s.inviter_id", userId).orWhere("s.invitee_id", userId)),
    );
    for (const id of ids) {
      await endCall(id, "disconnected");
    }
  }

  // Lo usa el reporte (paso 38): consulta a la base, funciona con filas de otro proceso.
  async function endBetween(userA, userB, reason) {
    const result = await db.raw(
      `select vc.id from video_calls vc
       join tandem_sessions s on s.id = vc.session_id
       where vc.status in ('pending', 'active') and s.ended_at is null
         and ((s.inviter_id = ? and s.invitee_id = ?) or (s.inviter_id = ? and s.invitee_id = ?))`,
      [userA, userB, userB, userA],
    );
    for (const row of result.rows) {
      await endCall(row.id, reason);
    }
  }

  async function propose(user, { sessionId }) {
    await checkSession(user.id, sessionId);
    const open = await db("video_calls")
      .where({ session_id: sessionId })
      .whereIn("status", OPEN)
      .first();
    if (open) {
      throw new CallError("CALL_BUSY");
    }
    const last = lastProposalAt.get(sessionId) ?? 0;
    if (Date.now() - last < videoConfig.proposalCooldownSec * 1000) {
      throw new CallError("CALL_RATE_LIMITED");
    }
    let call;
    try {
      const inserted = await db("video_calls")
        .insert({ session_id: sessionId, proposer_id: user.id })
        .returning("*");
      call = inserted[0];
    } catch (error) {
      // Dos propuestas simultáneas: el índice único parcial deja pasar una sola.
      if (error.code === "23505") {
        throw new CallError("CALL_BUSY");
      }
      throw error;
    }
    lastProposalAt.set(sessionId, Date.now());
    const ttlMs = videoConfig.inviteTtlSec * 1000;
    const expiresAt = Date.now() + ttlMs;
    expiryTimers.set(
      call.id,
      setTimeout(
        safely(() => expire(call.id)),
        ttlMs,
      ),
    );

    const session = getOpenSession(sessionId);
    const otherId = session.participants.find((id) => id !== user.id);
    io.to(userRoom(otherId)).emit("call:proposed", {
      callId: call.id,
      sessionId,
      from: serializePublicUser(user),
      expiresAt,
      serverNow: Date.now(),
    });
    return { callId: call.id, expiresAt };
  }

  async function respond(user, { callId, accept }) {
    const call = await checkCall(user.id, callId);
    if (call.status !== "pending" || call.proposer_id === user.id) {
      throw new CallError("CALL_NOT_FOUND");
    }
    if (!accept) {
      const updated = await db("video_calls")
        .where({ id: callId, status: "pending" })
        .update({ status: "rejected", ended_at: db.fn.now() });
      if (!updated) {
        throw new CallError("CALL_NOT_FOUND");
      }
      clearExpiry(callId);
      io.to(userRoom(call.proposer_id)).emit("call:rejected", { callId });
      return {};
    }
    const updated = await db("video_calls")
      .where({ id: callId, status: "pending" })
      .update({ status: "active", started_at: db.fn.now() });
    if (!updated) {
      throw new CallError("CALL_NOT_FOUND");
    }
    clearExpiry(callId);
    io.to(userRoom(call.inviter_id))
      .to(userRoom(call.invitee_id))
      .emit("call:accepted", { callId });
    return {};
  }

  async function cancel(user, { callId }) {
    const call = await checkCall(user.id, callId);
    if (call.status !== "pending" || call.proposer_id !== user.id) {
      throw new CallError("CALL_NOT_FOUND");
    }
    const updated = await db("video_calls")
      .where({ id: callId, status: "pending" })
      .update({ status: "cancelled", ended_at: db.fn.now() });
    if (updated) {
      clearExpiry(callId);
      io.to(userRoom(otherOf(call, user.id))).emit("call:cancelled", { callId });
    }
    return {};
  }

  // El invitado avisa que ya tiene medios y handlers: recién ahí quien propuso manda la oferta.
  async function ready(user, { callId }) {
    const call = await checkCall(user.id, callId);
    if (call.status !== "active" || call.proposer_id === user.id) {
      throw new CallError("CALL_NOT_FOUND");
    }
    io.to(userRoom(call.proposer_id)).emit("call:ready", { callId });
    return {};
  }

  // offer, answer e ice: sólo en llamada activa y sólo al otro participante.
  function relay(event) {
    return async (user, payload) => {
      const call = await checkCall(user.id, payload.callId);
      if (call.status !== "active") {
        throw new CallError("CALL_NOT_FOUND");
      }
      io.to(userRoom(otherOf(call, user.id))).emit(event, payload);
      return {};
    };
  }

  async function hangup(user, { callId, reason }) {
    const call = await checkCall(user.id, callId);
    if (!OPEN.includes(call.status)) {
      throw new CallError("CALL_NOT_FOUND");
    }
    await endCall(callId, reason ?? "hangup");
    return {};
  }

  const handlers = [
    ["call:propose", sessionIdSchema, propose],
    ["call:respond", respondSchema, respond],
    ["call:cancel", callIdSchema, cancel],
    ["call:ready", callIdSchema, ready],
    ["call:offer", sdpSchema, relay("call:offer")],
    ["call:answer", sdpSchema, relay("call:answer")],
    ["call:ice", iceSchema, relay("call:ice")],
    ["call:hangup", hangupSchema, hangup],
  ];

  // Lo llama registerSessionHandlers del motor de sesión para cada socket.
  function registerHandlers(socket) {
    const user = socket.data.user;
    for (const [event, schema, handle] of handlers) {
      socket.on(
        event,
        safely(async (payload, ack) => {
          const parsed = schema.safeParse(payload);
          if (!parsed.success) {
            replyError(ack, "VALIDATION_ERROR");
            return;
          }
          try {
            reply(ack, { ok: true, ...(await handle(user, parsed.data)) });
          } catch (error) {
            if (error instanceof CallError) {
              replyError(ack, error.code);
              return;
            }
            throw error;
          }
        }),
      );
    }
  }

  function stopAll() {
    for (const timer of expiryTimers.values()) {
      clearTimeout(timer);
    }
    expiryTimers.clear();
    lastProposalAt.clear();
  }

  // Las llamadas no sobreviven a un reinicio, igual que las sesiones.
  const cleanup = db
    .raw(
      `update video_calls set status = 'ended', ended_at = now(), end_reason = 'session_ended'
       where status in ('pending', 'active')`,
    )
    .catch((error) => {
      console.error(
        JSON.stringify({ level: "error", msg: "video_calls_cleanup_failed", error: error.message }),
      );
    });

  return {
    ready: cleanup,
    registerHandlers,
    endCall,
    endForSession,
    endBetween,
    onLastSocketDisconnected,
    stopAll,
  };
}
