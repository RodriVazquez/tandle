import { Router } from "express";
import { requireOnboarded } from "../auth/guards.js";
import { listAchievements } from "./achievements.js";
import { streaksOf } from "./streaks.js";

export function createProgressRouter() {
  const router = Router();

  router.get("/me/progress", requireOnboarded, async (req, res) => {
    const [streaks, achievements] = await Promise.all([
      streaksOf(req.user.id, req.user.timezone),
      listAchievements(req.user.id),
    ]);
    res.json({
      data: {
        currentStreak: streaks.current,
        bestStreak: streaks.best,
        practicedToday: streaks.practicedToday,
        achievements,
      },
    });
  });

  return router;
}
