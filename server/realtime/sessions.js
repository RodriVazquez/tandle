import { config } from "../config.js";
import { db } from "../db.js";

export const userRoom = (userId) => `user:${userId}`;
export const sessionRoom = (sessionId) => `session:${sessionId}`;

// Motor de sesiones tándem: una instancia por servidor (la crea attachRealtime). Versión inicial:
// crea la sesión. El paso 25 agrega relojes de fase y fin, chat, reconexión y cierre.
// `changePresence(userId, change)` aplica un cambio de presencia y avisa a los amigos.
export function createSessionEngine({ io, presence, changePresence }) {
  async function startSession({ matchId, inviterId, inviteeId }) {
    const [inviter, invitee] = await Promise.all([
      db("users").where({ id: inviterId }).first(),
      db("users").where({ id: inviteeId }).first(),
    ]);
    // Timestamps del servidor: el cliente dibuja la cuenta regresiva desde estos valores.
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
    const session = inserted[0];

    for (const userId of [inviterId, inviteeId]) {
      io.in(userRoom(userId)).socketsJoin(sessionRoom(session.id));
      await changePresence(userId, () => presence.setInSession(userId, true));
    }
    io.to(userRoom(inviterId)).to(userRoom(inviteeId)).emit("session:started", {
      sessionId: session.id,
    });
    return session;
  }

  // Sin relojes todavía: el paso 25 cancela acá sus timers.
  function stopAll() {}

  return { startSession, stopAll };
}
