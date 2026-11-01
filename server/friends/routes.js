import { Router } from "express";
import { z } from "zod";
import { requireOnboarded } from "../auth/guards.js";
import { db } from "../db.js";
import { ageFrom } from "../lib/age.js";
import { AppError, validate } from "../lib/http.js";
import { FRIENDSHIP_FROM, friendshipBetween, notifyFriendshipEnded } from "../safety/visibility.js";

const FRIENDS_SQL = `
select m.id as match_id, u.id, u.display_name, u.birth_date, u.native_language,
       u.learning_language, u.level, u.avatar_preset, (u.avatar_path is not null) as has_photo,
       u.intro_audio_duration_ms, u.status as account_status
${FRIENDSHIP_FROM}
order by lower(u.display_name), u.id
`;

const friendParams = z.object({ userId: z.coerce.number().int().positive() });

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
        introAudioMs: row.intro_audio_duration_ms ?? null,
        status: presenceStatus(req.app, row),
      })),
    });
  });

  // Unmatch: deshace la amistad sin bloquear.
  router.delete("/friends/:userId", requireOnboarded, async (req, res) => {
    const { userId } = validate(friendParams, req.params);
    const me = req.user.id;
    const friendship = await friendshipBetween(me, userId);
    if (!friendship) {
      throw new AppError(404, "NOT_FOUND", "No son amigos");
    }
    await db("matches")
      .where({ id: friendship.matchId })
      .whereNull("unmatched_at")
      .update({ unmatched_at: db.fn.now() });
    notifyFriendshipEnded(req.app, me, userId);
    res.status(204).end();
  });

  return router;
}
