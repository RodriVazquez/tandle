import { setTimeout as delay } from "node:timers/promises";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { localDay } from "../lib/time.js";
import { computeStreaks } from "../progress/streaks.js";
import { createUser, loginAgent, resetUserData } from "./helpers.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const TZ = "America/Argentina/Buenos_Aires";

// Los listeners son asíncronos: sondeo corto hasta que la condición se cumpla.
async function eventually(check, timeoutMs = 2000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await check();
    if (value) {
      return value;
    }
    if (Date.now() > deadline) {
      throw new Error("La condición no se cumplió a tiempo");
    }
    await delay(25);
  }
}

const unlocked = async (userId) =>
  db("user_achievements").where({ user_id: userId }).pluck("achievement_key");
const hasAchievement = (userId, key) => async () => (await unlocked(userId)).includes(key);
const activityRows = (userId) => db("activity_days").where({ user_id: userId });
const daysAgo = (n) => localDay(new Date(Date.now() - n * DAY_MS), TZ);

async function insertReviews(userId, count, reviewedAt = new Date()) {
  const card = await db("flashcards").where({ language: "en" }).first("id");
  const rows = Array.from({ length: count }, () => ({
    user_id: userId,
    card_id: card.id,
    grade: "good",
    reviewed_at: reviewedAt,
  }));
  await db("flashcard_reviews").insert(rows);
  return card.id;
}

describe("computeStreaks", () => {
  it("vacío → 0 y 0", () => {
    expect(computeStreaks([], "2026-10-10")).toEqual({ current: 0, best: 0 });
  });

  it("hoy y ayer cuentan 2; si termina ayer también cuenta", () => {
    expect(computeStreaks(["2026-10-09", "2026-10-10"], "2026-10-10")).toEqual({
      current: 2,
      best: 2,
    });
    expect(computeStreaks(["2026-10-08", "2026-10-09"], "2026-10-10").current).toBe(2);
  });

  it("un hueco corta la racha y best guarda la corrida más larga", () => {
    const days = [
      "2026-09-01",
      "2026-09-02",
      "2026-09-03",
      "2026-09-04",
      "2026-10-07",
      "2026-10-10",
    ];
    expect(computeStreaks(days, "2026-10-10")).toEqual({ current: 1, best: 4 });
    expect(computeStreaks(["2026-10-07"], "2026-10-10").current).toBe(0);
    expect(computeStreaks(["2026-09-30", "2026-10-01"], "2026-10-01").current).toBe(2);
  });
});

describe("rachas y logros desde los eventos", () => {
  let app;
  const received = [];
  const onUnlocked = (payload) => received.push(payload);

  beforeAll(async () => {
    await resetUserData();
    app = createApp(); // registra los listeners de progreso
    events.on(EVENTS.ACHIEVEMENT_UNLOCKED, onUnlocked);
  });

  afterAll(() => {
    events.off(EVENTS.ACHIEVEMENT_UNLOCKED, onUnlocked);
  });

  it("match y test de nivel desbloquean sus logros y emiten achievement.unlocked", async () => {
    const a = await createUser();
    const b = await createUser({ native: "en", learning: "es" });
    events.emit(EVENTS.MATCH_CREATED, { matchId: 1, userIds: [a.id, b.id] });
    events.emit(EVENTS.PLACEMENT_COMPLETED, { userId: a.id, level: "intermediate" });
    await eventually(hasAchievement(a.id, "first_match"));
    await eventually(hasAchievement(b.id, "first_match"));
    await eventually(hasAchievement(a.id, "placement_done"));
    expect(received).toContainEqual({ userId: a.id, key: "first_match" });
    expect(received).toContainEqual({ userId: a.id, key: "placement_done" });
  });

  it("una sesión tándem larga marca el día y da first_session a ambos", async () => {
    const a = await createUser();
    const b = await createUser({ native: "en", learning: "es" });
    const payload = {
      sessionId: 1,
      userIds: [a.id, b.id],
      endReason: "completed",
      extended: false,
      durationSec: 4,
    };
    events.emit(EVENTS.SESSION_ENDED, payload);
    for (const user of [a, b]) {
      await eventually(hasAchievement(user.id, "first_session"));
      const rows = await eventually(async () => {
        const found = await activityRows(user.id);
        return found.length > 0 ? found : null;
      });
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ day: localDay(new Date(), TZ), reason: "peer_session" });
    }
    expect(await unlocked(a.id)).not.toContain("first_extended_session");

    // Repetir el evento no agrega filas ni vuelve a emitir.
    const before = received.length;
    events.emit(EVENTS.SESSION_ENDED, payload);
    await delay(300);
    expect(await activityRows(a.id)).toHaveLength(1);
    expect(await db("user_achievements").where({ user_id: a.id })).toHaveLength(1);
    expect(received.length).toBe(before);
  });

  it("una sesión corta y no extendida no marca el día", async () => {
    const a = await createUser();
    events.emit(EVENTS.SESSION_ENDED, {
      sessionId: 2,
      userIds: [a.id],
      endReason: "left",
      extended: false,
      durationSec: 1,
    });
    await delay(300);
    expect(await activityRows(a.id)).toHaveLength(0);
    expect(await unlocked(a.id)).toEqual([]);
  });

  it("una sesión extendida da first_extended_session", async () => {
    const a = await createUser();
    events.emit(EVENTS.SESSION_ENDED, {
      sessionId: 3,
      userIds: [a.id],
      endReason: "left",
      extended: true,
      durationSec: 2,
    });
    await eventually(hasAchievement(a.id, "first_extended_session"));
    expect(await unlocked(a.id)).toContain("first_session");
    expect(await activityRows(a.id)).toHaveLength(1);
  });

  it("una sesión de tutor con 5 mensajes marca ai_session y first_ai_session", async () => {
    const a = await createUser();
    events.emit(EVENTS.AI_SESSION_ENDED, { aiSessionId: 1, userId: a.id, userMessageCount: 5 });
    await eventually(hasAchievement(a.id, "first_ai_session"));
    const rows = await eventually(async () => {
      const found = await activityRows(a.id);
      return found.length > 0 ? found : null;
    });
    expect(rows[0].reason).toBe("ai_session");

    const b = await createUser();
    events.emit(EVENTS.AI_SESSION_ENDED, { aiSessionId: 2, userId: b.id, userMessageCount: 2 });
    await eventually(hasAchievement(b.id, "first_ai_session"));
    await delay(300);
    expect(await activityRows(b.id)).toHaveLength(0);
  });

  it("el décimo repaso del día marca flashcards y 50 en total dan flashcards_50", async () => {
    const a = await createUser();
    const cardId = await insertReviews(a.id, 9);
    events.emit(EVENTS.FLASHCARD_REVIEWED, { userId: a.id, cardId, grade: "good" });
    await delay(300);
    expect(await activityRows(a.id)).toHaveLength(0);

    await insertReviews(a.id, 1);
    events.emit(EVENTS.FLASHCARD_REVIEWED, { userId: a.id, cardId, grade: "good" });
    const rows = await eventually(async () => {
      const found = await activityRows(a.id);
      return found.length > 0 ? found : null;
    });
    expect(rows[0].reason).toBe("flashcards");
    expect(await unlocked(a.id)).not.toContain("flashcards_50");

    await insertReviews(a.id, 40, new Date(Date.now() - 3 * DAY_MS));
    events.emit(EVENTS.FLASHCARD_REVIEWED, { userId: a.id, cardId, grade: "good" });
    await eventually(hasAchievement(a.id, "flashcards_50"));
    expect(await activityRows(a.id)).toHaveLength(1);
  });

  it("hoy, ayer y anteayer desbloquean streak_3 y el progreso lo refleja", async () => {
    const a = await createUser({ timezone: TZ });
    await db("activity_days").insert([
      { user_id: a.id, day: daysAgo(2), reason: "flashcards" },
      { user_id: a.id, day: daysAgo(1), reason: "flashcards" },
    ]);
    events.emit(EVENTS.AI_SESSION_ENDED, { aiSessionId: 3, userId: a.id, userMessageCount: 5 });
    await eventually(hasAchievement(a.id, "streak_3"));
    expect(await unlocked(a.id)).not.toContain("streak_7");

    const agent = await loginAgent(app, a);
    const res = await agent.get("/api/me/progress");
    expect(res.status).toBe(200);
    const { currentStreak, bestStreak, practicedToday, achievements } = res.body.data;
    expect(currentStreak).toBe(3);
    expect(practicedToday).toBe(true);
    expect(bestStreak).toBe(3);
    expect(achievements).toHaveLength(8);
    const byKey = Object.fromEntries(achievements.map((item) => [item.key, item]));
    expect(byKey.streak_3.unlockedAt).not.toBeNull();
    expect(byKey.first_ai_session.unlockedAt).not.toBeNull();
    expect(byKey.streak_7.unlockedAt).toBeNull();
    expect(byKey.first_match.unlockedAt).toBeNull();
    expect(byKey.streak_3).toHaveProperty("nameEs");
  });

  it("GET /api/me/progress exige sesión", async () => {
    const res = await request(app).get("/api/me/progress");
    expect(res.status).toBe(401);
  });
});
