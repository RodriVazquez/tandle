import { Router } from "express";
import { z } from "zod";
import { requireOnboarded, requirePlaced } from "../auth/guards.js";
import { validate } from "../lib/http.js";
import { createAiClient } from "./gateway.js";
import { requestSuggestion, suggestionStatus } from "./suggestions.js";
import { translate, translationStatus } from "./translations.js";
import { aiStatus, endSession, sendMessage, startSession } from "./tutor.js";

const idParams = z.object({ id: z.coerce.number().int().positive() });
const messageSchema = z.object({ content: z.string().trim().min(1).max(1000) });
// Sin `text` se traduce el mensaje entero; con `text`, esa palabra o frase del mensaje.
const translationSchema = z.object({
  sessionId: z.number().int().positive(),
  messageId: z.number().int().positive(),
  text: z.string().trim().min(1).max(80).optional(),
});
const suggestionBody = z.object({ sessionId: z.number().int().positive() });
const suggestionQuery = z.object({ sessionId: z.coerce.number().int().positive() });

// deps.aiClient: los tests inyectan un falso (o null para simular que falta la clave).
export function createAiRouter(deps = {}) {
  const client = deps.aiClient === undefined ? createAiClient() : deps.aiClient;
  const router = Router();

  router.get("/ai/status", requireOnboarded, async (req, res) => {
    const [tutor, translations] = await Promise.all([
      aiStatus(req.user),
      translationStatus(req.user),
    ]);
    res.json({ data: { ...tutor, translations } });
  });

  router.post("/ai/sessions", requirePlaced, async (req, res) => {
    const session = await startSession(client, req.user);
    res.status(201).json({ data: { session } });
  });

  router.post("/ai/sessions/:id/messages", requirePlaced, async (req, res) => {
    const { id } = validate(idParams, req.params);
    const { content } = validate(messageSchema, req.body);
    const { reply, closed } = await sendMessage(client, req.user, id, content);
    res.json({ data: { reply, closed } });
  });

  router.post("/ai/sessions/:id/end", requirePlaced, async (req, res) => {
    const { id } = validate(idParams, req.params);
    res.json({ data: { session: await endSession(req.user, id, "user") } });
  });

  router.post("/ai/translations", requireOnboarded, async (req, res) => {
    const body = validate(translationSchema, req.body);
    res.json({ data: await translate(client, req.user, body) });
  });

  router.get("/ai/suggestions", requireOnboarded, async (req, res) => {
    const { sessionId } = validate(suggestionQuery, req.query);
    res.json({ data: { usage: await suggestionStatus(req.user, sessionId) } });
  });

  router.post("/ai/suggestions", requireOnboarded, async (req, res) => {
    const body = validate(suggestionBody, req.body);
    res.json({ data: await requestSuggestion(client, req.user, body) });
  });

  return router;
}
