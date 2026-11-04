import { Server } from "socket.io";
import { z } from "zod";
import { serializePublicUser } from "../auth/guards.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { FRIENDSHIP_FROM } from "../safety/visibility.js";
import { createInvites } from "./invites.js";
import { createPresence } from "./presence.js";
import { reply, replyError, safely } from "./safely.js";
import { createSessionEngine, userRoom } from "./sessions.js";

const CLOSED_STATUSES = new Set(["suspended", "deleted"]);
const setBusySchema = z.object({ busy: z.boolean() });

// Amigos según la regla única de server/safety/visibility.js (la misma de GET /api/friends y de
// friendshipBetween): un bloqueo no puede escaparse por la presencia.
export async function friendIdsOf(userId) {
  const result = await db.raw(`select u.id as friend_id ${FRIENDSHIP_FROM}`, { me: userId });
  return result.rows.map((row) => row.friend_id);
}

export function attachRealtime(httpServer, app) {
  const io = new Server(httpServer, { serveClient: false });
  const presence = createPresence();
  let closing = false;

  // Receta oficial de Socket.IO: el mismo middleware de express-session en el handshake.
  io.engine.use(app.locals.sessionMiddleware);

  const emitToUser = (userId, event, payload) => io.to(userRoom(userId)).emit(event, payload);

  async function notifyFriends(userId) {
    const status = presence.statusOf(userId);
    for (const friendId of await friendIdsOf(userId)) {
      emitToUser(friendId, "presence:update", { userId, status });
    }
  }

  // Aplica un cambio de presencia y avisa a los amigos sólo si el estado visible cambió.
  // Durante el cierre no avisa: los sockets se van todos juntos y la base puede estar cerrándose.
  async function changePresence(userId, change) {
    const before = presence.statusOf(userId);
    change();
    if (!closing && presence.statusOf(userId) !== before) {
      await notifyFriends(userId);
    }
  }

  const sessions = createSessionEngine({ io, presence, changePresence });
  const invites = createInvites({ io, presence, startSession: sessions.startSession });

  io.use(async (socket, next) => {
    try {
      const userId = socket.request.session?.userId;
      const user = userId ? await db("users").where({ id: userId }).first() : null;
      if (!user?.email_verified_at || CLOSED_STATUSES.has(user.status)) {
        next(new Error("UNAUTHENTICATED"));
        return;
      }
      socket.data.user = user;
      socket.data.sessionId = socket.request.sessionID;
      next();
    } catch (error) {
      next(error);
    }
  });

  io.on(
    "connection",
    safely(async (socket) => {
      const user = socket.data.user;
      socket.join(userRoom(user.id));

      socket.on(
        "presence:set-busy",
        safely(async (payload, ack) => {
          const parsed = setBusySchema.safeParse(payload);
          if (!parsed.success) {
            replyError(ack, "VALIDATION_ERROR");
            return;
          }
          await changePresence(user.id, () => presence.setManualBusy(user.id, parsed.data.busy));
          reply(ack, { ok: true });
        }),
      );
      invites.register(socket);
      sessions.registerSessionHandlers(socket);

      socket.on(
        "disconnect",
        safely(async () => {
          let wasLast = false;
          await changePresence(user.id, () => {
            wasLast = presence.disconnect(user.id, socket.id);
          });
          if (wasLast && !closing) {
            sessions.onLastSocketDisconnected(user.id);
          }
        }),
      );

      await changePresence(user.id, () => presence.connect(user.id, socket.id, user.status));
      await sessions.onSocketConnected(user.id, socket);
      const statuses = {};
      for (const friendId of await friendIdsOf(user.id)) {
        statuses[friendId] = presence.statusOf(friendId);
      }
      socket.emit("presence:snapshot", { statuses });
    }),
  );

  // Eventos de dominio → avisos en vivo.
  async function onMatchCreated({ matchId, userIds }) {
    const users = await db("users").whereIn("id", userIds);
    const byId = new Map(users.map((row) => [row.id, row]));
    for (const userId of userIds) {
      const other = byId.get(userIds.find((id) => id !== userId));
      if (other) {
        emitToUser(userId, "match:new", { matchId, user: serializePublicUser(other) });
      }
    }
  }

  async function onUserStatusChanged({ userId, status }) {
    await changePresence(userId, () => presence.setAccountStatus(userId, status));
    if (CLOSED_STATUSES.has(status)) {
      io.in(userRoom(userId)).disconnectSockets(true);
    }
  }

  // Sólo a los sockets del dueño del logro; si no está conectado, lo ve en su perfil.
  function onAchievementUnlocked({ userId, key }) {
    emitToUser(userId, "achievement:unlocked", { key });
  }

  const subscriptions = [
    [EVENTS.MATCH_CREATED, safely(onMatchCreated)],
    [EVENTS.USER_STATUS_CHANGED, safely(onUserStatusChanged)],
    [EVENTS.ACHIEVEMENT_UNLOCKED, onAchievementUnlocked],
  ];
  for (const [event, handler] of subscriptions) {
    events.on(event, handler);
  }

  // Cerrar el servidor también desuscribe del bus: si no, cada test sumaría listeners.
  const originalClose = io.close.bind(io);
  io.close = (callback) => {
    closing = true;
    invites.stopAll();
    sessions.stopAll();
    for (const [event, handler] of subscriptions) {
      events.off(event, handler);
    }
    return originalClose(callback);
  };

  // Cerrar sesión corta los sockets abiertos con esa cookie (los de otros dispositivos siguen): sin
  // esto, la pestaña quedaba conectada con la sesión ya destruida y los amigos la seguían viendo.
  async function disconnectSession(userId, sessionId) {
    for (const socket of await io.in(userRoom(userId)).fetchSockets()) {
      if (socket.data.sessionId === sessionId) {
        socket.disconnect(true);
      }
    }
  }

  app.locals.realtime = { io, presence, emitToUser, invites, sessions, disconnectSession };
  return io;
}
