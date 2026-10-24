import { z } from "zod";
import { config } from "../config.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { serializeMessage, serializeSession } from "../sessions/serialize.js";
import { createCallEngine } from "./calls.js";
import { reply, replyError, safely } from "./safely.js";
import { suggest } from "./suggestions.js";

export const userRoom = (userId) => `user:${userId}`;
export const sessionRoom = (sessionId) => `session:${sessionId}`;

const sessionIdSchema = z.object({ sessionId: z.number().int().positive() });
const messageSchema = z.object({
  sessionId: z.number().int().positive(),
  body: z.string().trim().min(1).max(1000),
});
const extendResponseSchema = z.object({
  sessionId: z.number().int().positive(),
  accept: z.boolean(),
});

// Motor de sesiones tándem: una instancia por servidor (la crea attachRealtime). El servidor es la
// autoridad del reloj: fase y fin salen de timers con config.timings y cada evento lleva serverNow.
// `changePresence(userId, change)` aplica un cambio de presencia y avisa a los amigos.
export function createSessionEngine({ io, presence, changePresence }) {
  const active = new Map(); // sessionId → estado en memoria
  const byUser = new Map(); // userId → sessionId abierta
  // Videollamada dentro de la sesión: sólo existe mientras la sesión está abierta en memoria.
  const calls = createCallEngine({ io, getOpenSession: (id) => active.get(id) ?? null });

  const otherOf = (state, userId) => state.participants.find((id) => id !== userId);
  const helperFor = (state, language) =>
    state.participants.find((id) => state.natives.get(id) === language) ?? null;

  async function stateFor(state) {
    const rows = await db("session_messages")
      .where({ session_id: state.id })
      .orderBy(["created_at", "id"]);
    return {
      session: serializeSession(state.row, { phase: state.phase, helperId: state.helperId }),
      messages: rows.map(serializeMessage),
      serverNow: Date.now(),
    };
  }

  function clearTimers(state) {
    clearTimeout(state.timers.phase);
    clearTimeout(state.timers.end);
    clearTimeout(state.timers.idle);
    clearTimeout(state.extension?.timer);
    for (const timer of state.grace.values()) {
      clearTimeout(timer);
    }
    state.grace.clear();
  }

  // Sin mensajes durante SUGGESTION_IDLE_SEC: nueva sugerencia y se vuelve a programar.
  // Cada mensaje (y cada sugerencia) reinicia la espera.
  function scheduleIdle(state) {
    clearTimeout(state.timers.idle);
    state.timers.idle = setTimeout(
      safely(async () => {
        if (active.has(state.id)) {
          await offerSuggestion(state);
        }
      }),
      config.timings.suggestionIdleSec * 1000,
    );
  }

  async function offerSuggestion(state) {
    scheduleIdle(state);
    await suggest(state, io);
  }

  async function startSession({ matchId, inviterId, inviteeId }) {
    const [inviter, invitee] = await Promise.all([
      db("users").where({ id: inviterId }).first(),
      db("users").where({ id: inviteeId }).first(),
    ]);
    const now = Date.now();
    const inserted = await db("tandem_sessions")
      .insert({
        match_id: matchId,
        inviter_id: inviterId,
        invitee_id: inviteeId,
        first_language: invitee.learning_language,
        second_language: inviter.learning_language,
        started_at: new Date(now),
        phase_switch_at: new Date(now + config.timings.phaseSwitchSec * 1000),
        scheduled_end_at: new Date(now + config.timings.sessionDurationSec * 1000),
      })
      .returning("*");
    const row = inserted[0];

    const state = {
      id: row.id,
      row,
      participants: [inviterId, inviteeId],
      natives: new Map([
        [inviterId, inviter.native_language],
        [inviteeId, invitee.native_language],
      ]),
      phase: 1,
      helperId: null,
      extended: false,
      extension: null, // { deadline, accepted: Set, timer } mientras se espera la respuesta
      timers: {},
      grace: new Map(),
    };
    state.helperId = helperFor(state, row.first_language);
    state.timers.phase = setTimeout(() => switchPhase(state), config.timings.phaseSwitchSec * 1000);
    state.timers.end = setTimeout(
      safely(() => reachEnd(state)),
      config.timings.sessionDurationSec * 1000,
    );
    active.set(state.id, state);

    for (const userId of state.participants) {
      byUser.set(userId, state.id);
      io.in(userRoom(userId)).socketsJoin(sessionRoom(state.id));
      await changePresence(userId, () => presence.setInSession(userId, true));
    }
    io.to(userRoom(inviterId)).to(userRoom(inviteeId)).emit("session:started", {
      sessionId: state.id,
    });
    // Primera sugerencia para el nativo del primer idioma.
    safely(() => offerSuggestion(state))();
    return row;
  }

  function switchPhase(state) {
    state.phase = 2;
    state.helperId = helperFor(state, state.row.second_language);
    io.to(sessionRoom(state.id)).emit("session:phase", {
      phase: 2,
      language: state.row.second_language,
      helperId: state.helperId,
      serverNow: Date.now(),
    });
    // Cambió el helper: el nativo del segundo idioma recibe su sugerencia.
    safely(() => offerSuggestion(state))();
  }

  // Un participante cuenta como conectado si tiene al menos un socket (una sola instancia).
  const isConnected = (userId) => (io.sockets.adapter.rooms.get(userRoom(userId))?.size ?? 0) > 0;

  // Fin programado: con los dos conectados se propone extender; si no, termina.
  async function reachEnd(state) {
    if (state.extended || !active.has(state.id)) {
      return;
    }
    if (!state.participants.every(isConnected)) {
      await endSession(state.id, "completed");
      return;
    }
    const windowMs = config.timings.extensionWindowSec * 1000;
    const deadline = Date.now() + windowMs;
    state.extension = {
      deadline,
      accepted: new Set(),
      timer: setTimeout(
        safely(() => endSession(state.id, "completed")),
        windowMs,
      ),
    };
    io.to(sessionRoom(state.id)).emit("session:extend-prompt", {
      sessionId: state.id,
      deadline,
      serverNow: Date.now(),
    });
  }

  // Los dos aceptaron: la sesión sigue sin temporizador de fin (sólo leave o la gracia la cierran).
  async function extend(state) {
    clearTimeout(state.extension.timer);
    state.extension = null;
    const result = await db.raw(
      "update tandem_sessions set extended = true where id = ? and ended_at is null returning *",
      [state.id],
    );
    if (!result.rows[0]) {
      return;
    }
    state.extended = true;
    state.row = result.rows[0];
    io.to(sessionRoom(state.id)).emit("session:extended", { sessionId: state.id });
  }

  // Idempotente: salida, gracia y fin programado pueden competir; sólo el primero cierra.
  async function endSession(sessionId, reason) {
    const result = await db.raw(
      `update tandem_sessions set ended_at = now(), end_reason = ?
       where id = ? and ended_at is null returning *`,
      [reason, sessionId],
    );
    const row = result.rows[0];
    if (!row) {
      return null;
    }
    const state = active.get(sessionId);
    const userIds = [row.inviter_id, row.invitee_id];
    if (state) {
      clearTimers(state);
      active.delete(sessionId);
    }
    for (const userId of userIds) {
      if (byUser.get(userId) === sessionId) {
        byUser.delete(userId);
      }
      await changePresence(userId, () => presence.setInSession(userId, false));
    }
    // Una llamada abierta termina con la sesión (call:ended con 'session_ended').
    await calls.endForSession(sessionId);
    io.to(sessionRoom(sessionId)).emit("session:ended", { sessionId, reason });
    io.in(sessionRoom(sessionId)).socketsLeave(sessionRoom(sessionId));
    events.emit(EVENTS.SESSION_ENDED, {
      sessionId,
      userIds,
      endReason: reason,
      extended: row.extended,
      durationSec: Math.round((new Date(row.ended_at) - new Date(row.started_at)) / 1000),
    });
    return row;
  }

  // Participante de una sesión abierta, o el código de error del ack.
  function openSessionFor(userId, sessionId) {
    const state = active.get(sessionId);
    if (!state) {
      return { error: "SESSION_ENDED" };
    }
    if (!state.participants.includes(userId)) {
      return { error: "NOT_PARTICIPANT" };
    }
    return { state };
  }

  async function participantCheck(userId, sessionId) {
    const opened = openSessionFor(userId, sessionId);
    if (opened.state || opened.error === "NOT_PARTICIPANT") {
      return opened;
    }
    // No está en memoria: o terminó, o nunca fue de este usuario.
    const row = await db("tandem_sessions").where({ id: sessionId }).first();
    const isParticipant = row && [row.inviter_id, row.invitee_id].includes(userId);
    return { error: isParticipant ? "SESSION_ENDED" : "NOT_PARTICIPANT" };
  }

  function registerSessionHandlers(socket) {
    const userId = socket.data.user.id;
    calls.registerHandlers(socket);

    socket.on(
      "session:join",
      safely(async (payload, ack) => {
        const parsed = sessionIdSchema.safeParse(payload);
        if (!parsed.success) {
          replyError(ack, "VALIDATION_ERROR");
          return;
        }
        const { state, error } = await participantCheck(userId, parsed.data.sessionId);
        if (error) {
          replyError(ack, error);
          return;
        }
        socket.join(sessionRoom(state.id));
        reply(ack, { ok: true, state: await stateFor(state) });
      }),
    );

    socket.on(
      "session:message",
      safely(async (payload, ack) => {
        const parsed = messageSchema.safeParse(payload);
        if (!parsed.success) {
          replyError(ack, "VALIDATION_ERROR");
          return;
        }
        const { state, error } = await participantCheck(userId, parsed.data.sessionId);
        if (error) {
          replyError(ack, error);
          return;
        }
        const inserted = await db("session_messages")
          .insert({ session_id: state.id, sender_id: userId, kind: "text", body: parsed.data.body })
          .returning("*");
        const message = serializeMessage(inserted[0]);
        io.to(sessionRoom(state.id)).emit("session:message", { message });
        scheduleIdle(state);
        reply(ack, { ok: true, message });
      }),
    );

    // Respuesta a la propuesta de extensión: un rechazo termina; dos aceptaciones extienden.
    socket.on(
      "session:extend-response",
      safely(async (payload, ack) => {
        const parsed = extendResponseSchema.safeParse(payload);
        if (!parsed.success) {
          replyError(ack, "VALIDATION_ERROR");
          return;
        }
        const { state, error } = await participantCheck(userId, parsed.data.sessionId);
        if (error) {
          replyError(ack, error);
          return;
        }
        if (!state.extension) {
          replyError(ack, "SESSION_ENDED");
          return;
        }
        if (!parsed.data.accept) {
          await endSession(state.id, "completed");
          reply(ack, { ok: true });
          return;
        }
        state.extension.accepted.add(userId);
        if (state.participants.every((id) => state.extension.accepted.has(id))) {
          await extend(state);
        }
        reply(ack, { ok: true });
      }),
    );

    // Pedido manual de sugerencia: sólo el helper actual (el nativo del idioma activo).
    socket.on(
      "session:suggest",
      safely(async (payload, ack) => {
        const parsed = sessionIdSchema.safeParse(payload);
        if (!parsed.success) {
          replyError(ack, "VALIDATION_ERROR");
          return;
        }
        const { state, error } = await participantCheck(userId, parsed.data.sessionId);
        if (error) {
          replyError(ack, error);
          return;
        }
        if (state.helperId !== userId) {
          replyError(ack, "NOT_HELPER");
          return;
        }
        await offerSuggestion(state);
        reply(ack, { ok: true });
      }),
    );

    socket.on(
      "session:leave",
      safely(async (payload, ack) => {
        const parsed = sessionIdSchema.safeParse(payload);
        if (!parsed.success) {
          replyError(ack, "VALIDATION_ERROR");
          return;
        }
        const { state, error } = await participantCheck(userId, parsed.data.sessionId);
        if (error) {
          replyError(ack, error);
          return;
        }
        await endSession(state.id, "left");
        reply(ack, { ok: true });
      }),
    );
  }

  // Un socket nuevo de alguien con sesión abierta: entra a la sala y, si estaba en gracia, vuelve.
  async function onSocketConnected(userId, socket) {
    const state = active.get(byUser.get(userId));
    if (!state) {
      return;
    }
    socket.join(sessionRoom(state.id));
    const grace = state.grace.get(userId);
    if (grace) {
      clearTimeout(grace);
      state.grace.delete(userId);
      socket.emit("session:state", await stateFor(state));
      io.to(userRoom(otherOf(state, userId))).emit("session:partner-reconnected", { userId });
    }
  }

  // Se cayó el último socket de un participante: el otro espera la gracia de reconexión.
  function onLastSocketDisconnected(userId) {
    // Sin sockets no hay medios: una llamada abierta termina con 'disconnected'.
    safely(() => calls.onLastSocketDisconnected(userId))();
    const state = active.get(byUser.get(userId));
    if (!state || state.grace.has(userId)) {
      return;
    }
    const graceMs = config.timings.reconnectGraceSec * 1000;
    const graceEndsAt = Date.now() + graceMs;
    state.grace.set(
      userId,
      setTimeout(
        safely(() => endSession(state.id, "partner_disconnected")),
        graceMs,
      ),
    );
    io.to(userRoom(otherOf(state, userId))).emit("session:partner-disconnected", {
      userId,
      graceEndsAt,
      serverNow: Date.now(),
    });
  }

  function stopAll() {
    for (const state of active.values()) {
      clearTimers(state);
    }
    active.clear();
    byUser.clear();
    calls.stopAll();
  }

  return {
    startSession,
    endSession,
    registerSessionHandlers,
    onSocketConnected,
    onLastSocketDisconnected,
    stopAll,
    calls,
  };
}
