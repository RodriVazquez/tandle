import { Router } from "express";
import { requireOnboarded } from "../auth/guards.js";
import { db } from "../db.js";
import { ageFrom } from "../lib/age.js";

// Matches vigentes, sin bloqueo en ningún sentido y con el otro lado no borrado.
const FRIENDS_SQL = `
select m.id as match_id, u.id, u.display_name, u.birth_date, u.native_language,
       u.learning_language, u.level, u.avatar_preset, (u.avatar_path is not null) as has_photo,
       u.status as account_status
from matches m
join users u on u.id = case when m.user_a_id = :me then m.user_b_id else m.user_a_id end
where (m.user_a_id = :me or m.user_b_id = :me)
  and m.unmatched_at is null
  and u.status <> 'deleted'
  and not exists (select 1 from blocks b
                  where (b.blocker_id = :me and b.blocked_id = u.id)
                     or (b.blocker_id = u.id and b.blocked_id = :me))
order by lower(u.display_name), u.id
`;

// Sin servidor realtime adjunto (supertest pelado) nadie está conectado: todos offline.
// Una cuenta oculta se ve offline aunque tenga sockets abiertos.
function presenceStatus(app, row) {
  if (row.account_status !== "active") {
    return "offline";
  }
  return app.locals.realtime?.presence.statusOf(row.id) ?? "offline";
}

export function createFriendsRouter() {
  const router = Router();

  router.get("/friends", requireOnboarded, async (req, res) => {
    const result = await db.raw(FRIENDS_SQL, { me: req.user.id });
    res.json({
      data: result.rows.map((row) => ({
        userId: row.id,
        matchId: row.match_id,
        displayName: row.display_name,
        age: ageFrom(row.birth_date),
        nativeLanguage: row.native_language,
        learningLanguage: row.learning_language,
        level: row.level,
        avatarPreset: row.avatar_preset,
        hasPhoto: row.has_photo,
        status: presenceStatus(req.app, row),
      })),
    });
  });

  return router;
}
