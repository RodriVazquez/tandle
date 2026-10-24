import { Router } from "express";
import { z } from "zod";
import { requireOnboarded } from "../auth/guards.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { AppError, validate } from "../lib/http.js";
import { notifyFriendshipEnded } from "./visibility.js";

const REPORT_REASONS = [
  "spam",
  "harassment",
  "inappropriate",
  "underage",
  "other",
  "recorded_without_consent",
];

const userParams = z.object({ userId: z.coerce.number().int().positive() });
const reportSchema = z.object({
  reportedId: z.number().int().positive(),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(500).optional(),
});

const selfTarget = (field) =>
  new AppError(422, "VALIDATION_ERROR", "No podés hacerlo sobre vos", {
    [field]: ["No podés elegirte a vos"],
  });

async function existingUser(userId) {
  const user = await db("users").where({ id: userId }).first();
  if (!user || user.status === "deleted") {
    throw new AppError(404, "NOT_FOUND", "Persona no encontrada");
  }
  return user;
}

export function createSafetyRouter() {
  const router = Router();

  // Bloquear: se dejan de ver en todos lados (feed, amigos, invitaciones) y se deshace el match.
  router.post("/blocks/:userId", requireOnboarded, async (req, res) => {
    const { userId } = validate(userParams, req.params);
    const me = req.user.id;
    if (userId === me) {
      throw selfTarget("userId");
    }
    await existingUser(userId);
    await db.transaction(async (trx) => {
      await trx.raw(
        `insert into blocks (blocker_id, blocked_id) values (?, ?)
         on conflict do nothing`,
        [me, userId],
      );
      await trx("matches")
        .where({ user_a_id: Math.min(me, userId), user_b_id: Math.max(me, userId) })
        .whereNull("unmatched_at")
        .update({ unmatched_at: trx.fn.now() });
    });
    notifyFriendshipEnded(req.app, me, userId);
    res.status(204).end();
  });

  // Reportar: al primer reporte la cuenta queda oculta hasta que un admin la revise.
  router.post("/reports", requireOnboarded, async (req, res) => {
    const body = validate(reportSchema, req.body);
    const me = req.user.id;
    if (body.reportedId === me) {
      throw selfTarget("reportedId");
    }
    const reported = await existingUser(body.reportedId);
    const inserted = await db("reports")
      .insert({
        reporter_id: me,
        reported_id: reported.id,
        reason: body.reason,
        details: body.details ? body.details : null,
      })
      .returning("id");

    if (reported.status === "active") {
      const hidden = await db("users")
        .where({ id: reported.id, status: "active" })
        .update({ status: "hidden", updated_at: db.fn.now() });
      if (hidden) {
        events.emit(EVENTS.USER_STATUS_CHANGED, { userId: reported.id, status: "hidden" });
      }
    }
    // Una videollamada abierta entre los dos se corta (motivo 'reported').
    await req.app.locals.realtime?.sessions.calls.endBetween(me, reported.id, "reported");
    res.status(201).json({ data: { reportId: inserted[0].id } });
  });

  return router;
}
