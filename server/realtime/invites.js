import { randomUUID } from "node:crypto";
import { z } from "zod";
import { serializePublicUser } from "../auth/guards.js";
import { config } from "../config.js";
import { db } from "../db.js";
import { isBlockedEitherWay } from "../safety/visibility.js";
import { reply, replyError, safely } from "./safely.js";
import { userRoom } from "./sessions.js";

const sendSchema = z.object({ toUserId: z.number().int().positive() });
const respondSchema = z.object({ inviteId: z.string().min(1).max(64), accept: z.boolean() });

const pairKeyOf = (a, b) => `${Math.min(a, b)}:${Math.max(a, b)}`;

// Match vigente entre dos personas que siguen siendo amigas (sin bloqueo, ninguna borrada).
async function activeMatchId(a, b) {
  const match = await db("matches as m")
    .join("users as ua", "ua.id", "m.user_a_id")
    .join("users as ub", "ub.id", "m.user_b_id")
    .where({ "m.user_a_id": Math.min(a, b), "m.user_b_id": Math.max(a, b) })
    .whereNull("m.unmatched_at")
    .whereNot("ua.status", "deleted")
    .whereNot("ub.status", "deleted")
    .first("m.id");
  if (!match || (await isBlockedEitherWay(db, a, b))) {
    return null;
  }
  return match.id;
}

// Invitaciones en memoria (una sola instancia del servidor). Vencen a los INVITE_TTL_SEC.
export function createInvites({ io, presence, startSession }) {
  const invites = new Map();
  const byPair = new Map();

  const bothAvailable = (a, b) =>
    presence.statusOf(a) === "available" && presence.statusOf(b) === "available";

  // Saca la invitación de memoria y frena su timer. Devuelve la invitación o null.
  function take(inviteId) {
    const invite = invites.get(inviteId);
    if (!invite) {
      return null;
    }
    clearTimeout(invite.timer);
    invites.delete(inviteId);
    byPair.delete(invite.pairKey);
    return invite;
  }

  function expire(inviteId) {
    const invite = take(inviteId);
    if (invite) {
      io.to(userRoom(invite.fromId))
        .to(userRoom(invite.toId))
        .emit("invite:expired", { inviteId: invite.id });
    }
  }

  async function send(user, payload, ack) {
    const parsed = sendSchema.safeParse(payload);
    if (!parsed.success || parsed.data.toUserId === user.id) {
      replyError(ack, "VALIDATION_ERROR");
      return;
    }
    const toId = parsed.data.toUserId;
    if (!(await activeMatchId(user.id, toId))) {
      replyError(ack, "NOT_FRIENDS");
      return;
    }
    if (!bothAvailable(user.id, toId)) {
      replyError(ack, "NOT_AVAILABLE");
      return;
    }
    const pairKey = pairKeyOf(user.id, toId);
    if (byPair.has(pairKey)) {
      replyError(ack, "INVITE_PENDING");
      return;
    }

    const ttlMs = config.timings.inviteTtlSec * 1000;
    const invite = {
      id: randomUUID(),
      fromId: user.id,
      toId,
      pairKey,
      expiresAt: Date.now() + ttlMs,
    };
    invite.timer = setTimeout(() => expire(invite.id), ttlMs);
    invites.set(invite.id, invite);
    byPair.set(pairKey, invite.id);

    io.to(userRoom(toId)).emit("invite:received", {
      inviteId: invite.id,
      from: serializePublicUser(user),
      expiresAt: invite.expiresAt,
      serverNow: Date.now(),
    });
    reply(ack, { ok: true, inviteId: invite.id, expiresAt: invite.expiresAt });
  }

  async function respond(user, payload, ack) {
    const parsed = respondSchema.safeParse(payload);
    if (!parsed.success) {
      replyError(ack, "VALIDATION_ERROR");
      return;
    }
    const pending = invites.get(parsed.data.inviteId);
    if (!pending || pending.toId !== user.id || pending.expiresAt <= Date.now()) {
      replyError(ack, "INVITE_EXPIRED");
      return;
    }
    // Se saca antes de cualquier await: dos respuestas simultáneas no crean dos sesiones.
    const invite = take(pending.id);

    if (!parsed.data.accept) {
      io.to(userRoom(invite.fromId)).emit("invite:declined", { inviteId: invite.id });
      reply(ack, { ok: true });
      return;
    }

    // Revalida al aceptar: el estado pudo cambiar mientras la invitación esperaba.
    const matchId = await activeMatchId(invite.fromId, invite.toId);
    if (!matchId || !bothAvailable(invite.fromId, invite.toId)) {
      io.to(userRoom(invite.fromId))
        .to(userRoom(invite.toId))
        .emit("invite:expired", { inviteId: invite.id });
      replyError(ack, "NOT_AVAILABLE");
      return;
    }
    const session = await startSession({
      matchId,
      inviterId: invite.fromId,
      inviteeId: invite.toId,
    });
    reply(ack, { ok: true, sessionId: session.id });
  }

  function register(socket) {
    const user = socket.data.user;
    socket.on(
      "invite:send",
      safely((payload, ack) => send(user, payload, ack)),
    );
    socket.on(
      "invite:respond",
      safely((payload, ack) => respond(user, payload, ack)),
    );
  }

  // Cancela la invitación pendiente del par (bloqueo, unmatch: paso 38).
  function cancelPair(a, b) {
    const inviteId = byPair.get(pairKeyOf(a, b));
    if (inviteId) {
      expire(inviteId);
    }
  }

  function stopAll() {
    for (const invite of invites.values()) {
      clearTimeout(invite.timer);
    }
    invites.clear();
    byPair.clear();
  }

  return { register, cancelPair, stopAll };
}
