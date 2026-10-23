import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { AppError } from "../lib/http.js";
import { isBlockedEitherWay, isVisibleAccount } from "../safety/visibility.js";

// Consulta literal del blueprint §5 ("GET /api/discover"). No reescribir.
const CANDIDATES_SQL = `
select u.id, u.display_name, u.birth_date, u.native_language, u.learning_language, u.level,
       u.bio, u.avatar_preset, (u.avatar_path is not null) as has_photo,
       array_agg(ui.interest_id order by ui.interest_id) as shared_interest_ids,
       count(*) as shared_count
from users u
join user_interests ui on ui.user_id = u.id
join user_interests mine on mine.interest_id = ui.interest_id and mine.user_id = :me
where u.id <> :me
  and u.status = 'active'
  and u.email_verified_at is not null
  and u.onboarding_completed_at is not null
  and u.placement_completed_at is not null
  and u.native_language = :myLearning
  and u.learning_language = :myNative
  and not exists (select 1 from blocks b
                  where (b.blocker_id = :me and b.blocked_id = u.id)
                     or (b.blocker_id = u.id and b.blocked_id = :me))
  and not exists (select 1 from likes l where l.from_user_id = :me and l.to_user_id = u.id)
  and not exists (select 1 from matches m
                  where m.user_a_id = least(:me, u.id) and m.user_b_id = greatest(:me, u.id))
group by u.id
order by shared_count desc, u.last_active_at desc
limit 20
`;

// Años cumplidos a la fecha UTC de hoy; birth_date llega como "YYYY-MM-DD".
export function ageFrom(birthDate, today = new Date()) {
  const [year, month, day] = birthDate.split("-").map(Number);
  let age = today.getUTCFullYear() - year;
  const month0 = today.getUTCMonth() + 1;
  if (month0 < month || (month0 === month && today.getUTCDate() < day)) {
    age -= 1;
  }
  return age;
}

export async function findCandidates(user) {
  const result = await db.raw(CANDIDATES_SQL, {
    me: user.id,
    myNative: user.native_language,
    myLearning: user.learning_language,
  });
  return result.rows.map((row) => ({
    id: row.id,
    displayName: row.display_name,
    age: ageFrom(row.birth_date),
    nativeLanguage: row.native_language,
    learningLanguage: row.learning_language,
    level: row.level,
    bio: row.bio,
    avatarPreset: row.avatar_preset,
    hasPhoto: row.has_photo,
    sharedInterestIds: row.shared_interest_ids,
  }));
}

const notFound = () => new AppError(404, "NOT_FOUND", "Persona no encontrada");

// Destino inexistente, no activo, bloqueado o uno mismo: 404 (no revela por qué).
async function assertTarget(me, targetId) {
  if (targetId === me) {
    throw notFound();
  }
  const target = await db("users").where({ id: targetId }).first();
  if (!isVisibleAccount(target) || (await isBlockedEitherWay(db, me, targetId))) {
    throw notFound();
  }
}

// Serializa todas las decisiones de un par: dos likes simultáneos no crean dos matches.
async function lockPair(trx, a, b) {
  await trx.raw("select pg_advisory_xact_lock(?, ?)", [Math.min(a, b), Math.max(a, b)]);
}

async function insertDecision(trx, me, targetId, kind) {
  const existing = await trx("likes").where({ from_user_id: me, to_user_id: targetId }).first();
  if (existing) {
    throw new AppError(409, "ALREADY_DECIDED", "Ya decidiste sobre esta persona");
  }
  await trx("likes").insert({ from_user_id: me, to_user_id: targetId, kind });
}

export async function likeUser(me, targetId) {
  await assertTarget(me, targetId);
  const low = Math.min(me, targetId);
  const high = Math.max(me, targetId);

  const outcome = await db.transaction(async (trx) => {
    await lockPair(trx, me, targetId);
    await insertDecision(trx, me, targetId, "like");
    const reverse = await trx("likes")
      .where({ from_user_id: targetId, to_user_id: me, kind: "like" })
      .first();
    if (!reverse) {
      return { matched: false, matchId: null, created: false };
    }
    const inserted = await trx.raw(
      `insert into matches (user_a_id, user_b_id) values (?, ?)
       on conflict (user_a_id, user_b_id) do nothing returning id`,
      [low, high],
    );
    if (inserted.rows.length > 0) {
      return { matched: true, matchId: inserted.rows[0].id, created: true };
    }
    const existing = await trx("matches").where({ user_a_id: low, user_b_id: high }).first();
    return { matched: true, matchId: existing.id, created: false };
  });

  // Después del commit: quien escuche ya puede leer el match.
  if (outcome.created) {
    events.emit(EVENTS.MATCH_CREATED, { matchId: outcome.matchId, userIds: [low, high] });
  }
  return { matched: outcome.matched, matchId: outcome.matchId };
}

export async function passUser(me, targetId) {
  await assertTarget(me, targetId);
  await db.transaction(async (trx) => {
    await lockPair(trx, me, targetId);
    await insertDecision(trx, me, targetId, "pass");
  });
}
