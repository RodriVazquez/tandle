import { config } from "../config.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { logger } from "../lib/logger.js";
import { startOfLocalDay } from "../lib/time.js";
import { recordActivity } from "./streaks.js";

const FLASHCARDS_MILESTONE = 50;

// Desbloquea una vez: la segunda llamada no inserta ni emite nada.
export async function unlock(userId, key) {
  const inserted = await db.raw(
    `insert into user_achievements (user_id, achievement_key) values (?, ?)
     on conflict do nothing returning *`,
    [userId, key],
  );
  if (inserted.rows.length > 0) {
    events.emit(EVENTS.ACHIEVEMENT_UNLOCKED, { userId, key });
    return true;
  }
  return false;
}

export async function listAchievements(userId) {
  const rows = await db("achievements as a")
    .leftJoin("user_achievements as u", function joinMine() {
      this.on("u.achievement_key", "a.key").andOn("u.user_id", db.raw("?", [userId]));
    })
    .orderBy("a.sort_order")
    .select("a.*", "u.unlocked_at");
  return rows.map((row) => ({
    key: row.key,
    nameEs: row.name_es,
    nameEn: row.name_en,
    descriptionEs: row.description_es,
    descriptionEn: row.description_en,
    icon: row.icon,
    unlockedAt: row.unlocked_at ? row.unlocked_at.toISOString() : null,
  }));
}

async function onMatchCreated({ userIds }) {
  for (const userId of userIds) {
    await unlock(userId, "first_match");
  }
}

async function onPlacementCompleted({ userId }) {
  await unlock(userId, "placement_done");
}

async function onSessionEnded({ userIds, endReason, extended, durationSec }) {
  for (const userId of userIds) {
    if (extended || durationSec >= config.streaks.minPeerSessionSec) {
      await recordActivity(userId, "peer_session");
    }
    if (endReason === "completed" || extended) {
      await unlock(userId, "first_session");
    }
    if (extended) {
      await unlock(userId, "first_extended_session");
    }
  }
}

async function onAiSessionEnded({ userId, userMessageCount }) {
  if (userMessageCount >= 1) {
    await unlock(userId, "first_ai_session");
  }
  if (userMessageCount >= config.streaks.minAiUserMsgs) {
    await recordActivity(userId, "ai_session");
  }
}

async function onFlashcardReviewed({ userId }) {
  const user = await db("users").where({ id: userId }).first("timezone");
  if (!user) {
    return;
  }
  const today = await db("flashcard_reviews")
    .where({ user_id: userId })
    .where("reviewed_at", ">=", startOfLocalDay(new Date(), user.timezone))
    .count({ n: "*" })
    .first();
  if (Number(today.n) >= config.streaks.minFlashcardReviews) {
    await recordActivity(userId, "flashcards");
  }
  const total = await db("flashcard_reviews").where({ user_id: userId }).count({ n: "*" }).first();
  if (Number(total.n) >= FLASHCARDS_MILESTONE) {
    await unlock(userId, "flashcards_50");
  }
}

// El progreso nunca rompe la acción que lo disparó: cada listener captura y loguea.
function safe(event, handler) {
  return async (payload) => {
    try {
      await handler(payload);
    } catch (err) {
      logger.error("progress_listener_failed", { event, err });
    }
  };
}

let registered = false;

export function registerProgressListeners() {
  if (registered) {
    return;
  }
  registered = true;
  events.on(EVENTS.MATCH_CREATED, safe(EVENTS.MATCH_CREATED, onMatchCreated));
  events.on(EVENTS.PLACEMENT_COMPLETED, safe(EVENTS.PLACEMENT_COMPLETED, onPlacementCompleted));
  events.on(EVENTS.SESSION_ENDED, safe(EVENTS.SESSION_ENDED, onSessionEnded));
  events.on(EVENTS.AI_SESSION_ENDED, safe(EVENTS.AI_SESSION_ENDED, onAiSessionEnded));
  events.on(EVENTS.FLASHCARD_REVIEWED, safe(EVENTS.FLASHCARD_REVIEWED, onFlashcardReviewed));
}
