import { Router } from "express";
import { z } from "zod";
import { requireOnboarded } from "../auth/guards.js";
import { config } from "../config.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { AppError, validate } from "../lib/http.js";
import { startOfLocalDay } from "../lib/time.js";
import { GRADE_QUALITY, newCardState, review } from "./sm2.js";

const cardParams = z.object({ cardId: z.coerce.number().int().positive() });
const reviewSchema = z.object({ grade: z.enum(Object.keys(GRADE_QUALITY)) });

const LEVEL_ORDER = db.raw(
  "case f.level when 'beginner' then 0 when 'intermediate' then 1 else 2 end",
);

function serializeCard(row) {
  return {
    id: row.id,
    language: row.language,
    word: row.word,
    translation: row.translation,
    example: row.example,
    level: row.level,
  };
}

export function createFlashcardsRouter() {
  const router = Router();

  // Cola del día: primero las vencidas, después hasta `newPerDay` nuevas por día local.
  router.get("/flashcards/queue", requireOnboarded, async (req, res) => {
    const user = req.user;
    const now = new Date();
    const due = await db("flashcard_states as s")
      .join("flashcards as f", "f.id", "s.card_id")
      .where({ "s.user_id": user.id, "f.language": user.learning_language })
      .where("s.due_at", "<=", now)
      .orderBy([{ column: "s.due_at" }, { column: "f.id" }])
      .select("f.*", "s.due_at");

    const dayStart = startOfLocalDay(now, user.timezone);
    const introduced = await db("flashcard_states")
      .where({ user_id: user.id })
      .where("introduced_at", ">=", dayStart)
      .count({ n: "*" })
      .first();
    const newRemaining = Math.max(0, config.flashcards.newPerDay - Number(introduced.n));

    const fresh =
      newRemaining === 0
        ? []
        : await db("flashcards as f")
            .where("f.language", user.learning_language)
            .whereNotExists(
              db("flashcard_states as s").where("s.user_id", user.id).whereRaw("s.card_id = f.id"),
            )
            .orderBy([{ column: LEVEL_ORDER }, { column: "f.id" }])
            .limit(newRemaining)
            .select("f.*");

    res.json({
      data: {
        due: due.map((row) => ({ ...serializeCard(row), dueAt: row.due_at.toISOString() })),
        fresh: fresh.map(serializeCard),
        newRemaining,
      },
    });
  });

  router.post("/flashcards/:cardId/review", requireOnboarded, async (req, res) => {
    const { cardId } = validate(cardParams, req.params);
    const { grade } = validate(reviewSchema, req.body);
    const userId = req.user.id;
    const card = await db("flashcards")
      .where({ id: cardId, language: req.user.learning_language })
      .first();
    if (!card) {
      throw new AppError(404, "NOT_FOUND", "Tarjeta no encontrada");
    }

    const now = new Date();
    const next = await db.transaction(async (trx) => {
      const current = await trx("flashcard_states")
        .where({ user_id: userId, card_id: cardId })
        .forUpdate()
        .first();
      const state = current
        ? {
            ease: current.ease,
            intervalDays: current.interval_days,
            repetitions: current.repetitions,
          }
        : newCardState();
      const result = review(state, grade, now);
      const values = {
        ease: result.ease,
        interval_days: result.intervalDays,
        repetitions: result.repetitions,
        due_at: result.dueAt,
        last_reviewed_at: now,
      };
      // introduced_at sólo se fija al crear la fila (default now()).
      await trx("flashcard_states")
        .insert({ user_id: userId, card_id: cardId, ...values })
        .onConflict(["user_id", "card_id"])
        .merge(values);
      await trx("flashcard_reviews").insert({
        user_id: userId,
        card_id: cardId,
        grade,
        reviewed_at: now,
      });
      return result;
    });

    events.emit(EVENTS.FLASHCARD_REVIEWED, { userId, cardId, grade });
    res.json({ data: { dueAt: next.dueAt.toISOString(), intervalDays: next.intervalDays } });
  });

  return router;
}
