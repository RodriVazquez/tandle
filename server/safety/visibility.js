import { db } from "../db.js";

// Visibilidad compartida entre feed, amigos, presencia e invitaciones.

// La regla de amistad, escrita una sola vez: match vigente del usuario `:me`, sin bloqueo en
// ningún sentido y con el otro lado (`u`) no borrado. Quien la usa agrega su `select` adelante.
export const FRIENDSHIP_FROM = `
from matches m
join users u on u.id = case when m.user_a_id = :me then m.user_b_id else m.user_a_id end
where (m.user_a_id = :me or m.user_b_id = :me)
  and m.unmatched_at is null
  and u.status <> 'deleted'
  and not exists (select 1 from blocks b
                  where (b.blocker_id = :me and b.blocked_id = u.id)
                     or (b.blocker_id = u.id and b.blocked_id = :me))
`;

// `trx` puede ser `db` o una transacción en curso.
export async function isBlockedEitherWay(trx, a, b) {
  const result = await trx.raw(
    `select 1 from blocks
     where (blocker_id = ? and blocked_id = ?) or (blocker_id = ? and blocked_id = ?)
     limit 1`,
    [a, b, b, a],
  );
  return result.rows.length > 0;
}

export function isVisibleAccount(row) {
  return row?.status === "active";
}

// Dejaron de ser amigos (unmatch o bloqueo): cancela la invitación pendiente del par y avisa a los
// dos para que la lista se actualice en vivo. Sin servidor realtime (supertest) no hace nada.
export function notifyFriendshipEnded(app, a, b) {
  const realtime = app.locals.realtime;
  realtime?.invites.cancelPair(a, b);
  realtime?.emitToUser(a, "friend:removed", { userId: b });
  realtime?.emitToUser(b, "friend:removed", { userId: a });
}

// Si `a` y `b` son amigos según la regla de arriba: `{ matchId }` o null.
export async function friendshipBetween(a, b, trx = db) {
  if (a === b) {
    return null;
  }
  const result = await trx.raw(`select m.id as match_id ${FRIENDSHIP_FROM} and u.id = :other`, {
    me: a,
    other: b,
  });
  const row = result.rows[0];
  return row ? { matchId: row.match_id } : null;
}
