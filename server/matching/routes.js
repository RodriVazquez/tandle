import { Router } from "express";
import { z } from "zod";
import { requirePlaced } from "../auth/guards.js";
import { validate } from "../lib/http.js";
import { findCandidates, likeUser, passUser } from "./discover.js";

const targetSchema = z.object({ userId: z.coerce.number().int().positive() });

export function createMatchingRouter() {
  const router = Router();

  router.get("/discover", requirePlaced, async (req, res) => {
    res.json({ data: await findCandidates(req.user) });
  });

  router.post("/discover/:userId/like", requirePlaced, async (req, res) => {
    const { userId } = validate(targetSchema, req.params);
    res.json({ data: await likeUser(req.user.id, userId) });
  });

  router.post("/discover/:userId/pass", requirePlaced, async (req, res) => {
    const { userId } = validate(targetSchema, req.params);
    await passUser(req.user.id, userId);
    res.status(204).end();
  });

  return router;
}
