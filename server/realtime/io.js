import { Server } from "socket.io";
import { z } from "zod";
import { serializePublicUser } from "../auth/guards.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { createPresence } from "./presence.js";

const CLOSED_STATUSES = new Set(["suspended", "deleted"]);
const setBusySchema = z.object({ busy: z.boolean() });

const userRoom = (userId) => `user:${userId}`;

// Amigos = matches vigentes, sin bloqueo en ningún sentido, con el otro lado no borrado.
export async function friendIdsOf(userId) {
  const result = await db.raw(
    `select case when m.user_a_id = :me then m.user_b_id else m.user_a_id end as friend_id
     from matches m
     join users u on u.id = case when m.user_a_id = :me then m.user_b_id else m.user_a_id end
     where (m.user_a_id = :me or m.user_b_id = :me)
       and m.unmatched_at is null
       and u.status <> 'deleted'
       and not exists (select 1 from blocks b
                       where (b.blocker_id = :me and b.blocked_id = u.id)
                          or (b.blocker_id = u.id and b.blocked_id = :me))`,
    { me: userId },
  );
  return result.rows.map((row) => row.friend_id);
}

function ackError(ack, code) {
  if (typeof ack === "function") {
    ack({ ok: false, error: { code } });
  }
}

// Los listeners async de sockets y del bus no tienen quién capture sus errores: se loguean acá
// en vez de quedar como promesas rechazadas sin manejar.
function safely(handler) {
  return (...args) => {
    Promise.resolve()
      .then(() => handler(...args))
      .catch((error) => {
        console.error(
          JSON.stringify({ level: "error", msg: "realtime_handler_failed", error: error.message }),
        );
      });
  };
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

  io.use(async (socket, next) => {
    try {
      const userId = socket.request.session?.userId;
      const user = userId ? await db("users").where({ id: userId }).first() : null;
      if (!user?.email_verified_at || CLOSED_STATUSES.has(user.status)) {
        next(new Error("UNAUTHENTICATED"));
        return;
      }
      socket.data.user = user;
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
            ackError(ack, "VALIDATION_ERROR");
            return;
          }
          await changePresence(user.id, () => presence.setManualBusy(user.id, parsed.data.busy));
          if (typeof ack === "function") {
            ack({ ok: true });
          }
        }),
      );

      socket.on(
        "disconnect",
        safely(() => changePresence(user.id, () => presence.disconnect(user.id, socket.id))),
      );

      await changePresence(user.id, () => presence.connect(user.id, socket.id, user.status));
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

  const subscriptions = [
    [EVENTS.MATCH_CREATED, safely(onMatchCreated)],
    [EVENTS.USER_STATUS_CHANGED, safely(onUserStatusChanged)],
  ];
  for (const [event, handler] of subscriptions) {
    events.on(event, handler);
  }

  // Cerrar el servidor también desuscribe del bus: si no, cada test sumaría listeners.
  const originalClose = io.close.bind(io);
  io.close = (callback) => {
    closing = true;
    for (const [event, handler] of subscriptions) {
      events.off(event, handler);
    }
    return originalClose(callback);
  };

  app.locals.realtime = { io, presence, emitToUser };
  return io;
}
