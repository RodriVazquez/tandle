// Visibilidad compartida entre feed, amigos e invitaciones. El paso 38 la amplía.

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
