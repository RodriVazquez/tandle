import { Router } from "express";
import { z } from "zod";
import { requireOnboarded, serializeUser } from "../auth/guards.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { AppError, validate } from "../lib/http.js";
import { levelForScore, PLACEMENT_QUESTION_COUNT } from "./scoring.js";

const answersSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.number().int().positive(),
        choice: z.number().int().min(0).max(3),
      }),
    )
    .length(PLACEMENT_QUESTION_COUNT)
    .refine(
      (answers) => new Set(answers.map((a) => a.questionId)).size === answers.length,
      "Preguntas repetidas",
    ),
});

function questionsFor(language) {
  return db("placement_questions").where({ language }).orderBy("difficulty");
}

async function interestIdsOf(userId) {
  return db("user_interests")
    .where({ user_id: userId })
    .orderBy("interest_id")
    .pluck("interest_id");
}

export function createPlacementRouter() {
  const router = Router();

  // Nunca expone correct_index: el puntaje se calcula sólo en el servidor.
  router.get("/placement", requireOnboarded, async (req, res) => {
    const language = req.user.learning_language;
    const rows = await questionsFor(language);
    res.json({
      data: {
        language,
        questions: rows.map((row) => ({
          id: row.id,
          difficulty: row.difficulty,
          prompt: row.prompt,
          options: row.options,
        })),
      },
    });
  });

  router.post("/placement", requireOnboarded, async (req, res) => {
    const { answers } = validate(answersSchema, req.body);
    const language = req.user.learning_language;
    const questions = await questionsFor(language);
    const correctById = new Map(questions.map((q) => [q.id, q.correct_index]));
    if (answers.some((answer) => !correctById.has(answer.questionId))) {
      throw new AppError(422, "VALIDATION_ERROR", "Datos inválidos", {
        answers: ["Hay preguntas que no son de tu test"],
      });
    }

    const score = answers.filter((a) => correctById.get(a.questionId) === a.choice).length;
    const level = levelForScore(score);
    const user = await db.transaction(async (trx) => {
      await trx("placement_attempts").insert({ user_id: req.user.id, language, score, level });
      const updated = await trx("users")
        .where({ id: req.user.id })
        .update({ level, placement_completed_at: trx.fn.now(), updated_at: trx.fn.now() })
        .returning("*");
      return updated[0];
    });

    events.emit(EVENTS.PLACEMENT_COMPLETED, { userId: user.id, level });
    res.json({ data: { score, level, user: serializeUser(user, await interestIdsOf(user.id)) } });
  });

  return router;
}
