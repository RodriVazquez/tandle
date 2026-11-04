import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { levelForScore } from "../placement/scoring.js";
import { CLIENT_HEADER, createUser, loginAgent, resetUserData } from "./helpers.js";

// Respuestas con exactamente `correct` aciertos, leyendo las correctas de la base.
async function answersWith(language, correct) {
  const questions = await db("placement_questions").where({ language }).orderBy("difficulty");
  return questions.map((q, index) => ({
    questionId: q.id,
    choice: index < correct ? q.correct_index : (q.correct_index + 1) % 4,
  }));
}

describe("API del test de nivel", () => {
  let app;
  const listeners = [];

  beforeAll(async () => {
    await resetUserData();
    app = createApp();
  });

  afterEach(() => {
    for (const listener of listeners.splice(0)) {
      events.off(EVENTS.PLACEMENT_COMPLETED, listener);
    }
  });

  it("los bordes de puntaje dan el nivel esperado", () => {
    expect([0, 4, 5, 7, 8, 10].map(levelForScore)).toEqual([
      "beginner",
      "beginner",
      "intermediate",
      "intermediate",
      "advanced",
      "advanced",
    ]);
  });

  it("GET devuelve 10 preguntas del idioma que aprende, de 1 a 10 y sin la respuesta", async () => {
    const user = await createUser({ native: "es", learning: "en", placed: false, level: null });
    const agent = await loginAgent(app, user);
    const res = await agent.get("/api/placement");
    expect(res.status).toBe(200);
    expect(res.body.data.language).toBe("en");
    const questions = res.body.data.questions;
    expect(questions.map((q) => q.difficulty)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const question of questions) {
      expect(question.options).toHaveLength(4);
      expect(question).not.toHaveProperty("correctIndex");
      expect(question).not.toHaveProperty("correct_index");
    }
  });

  it("GET exige onboarding completo", async () => {
    const user = await createUser({ onboarded: false, placed: false });
    const agent = await loginAgent(app, user);
    const res = await agent.get("/api/placement");
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("ONBOARDING_REQUIRED");
  });

  it("sin el test hecho no hay tarjetas ni tutor", async () => {
    const user = await createUser({ native: "es", learning: "en", placed: false });
    const agent = await loginAgent(app, user);
    const queue = await agent.get("/api/flashcards/queue");
    expect(queue.status).toBe(403);
    expect(queue.body.error.code).toBe("PLACEMENT_REQUIRED");
    const tutor = await agent.post("/api/ai/sessions").set(CLIENT_HEADER).send({});
    expect(tutor.status).toBe(403);
    expect(tutor.body.error.code).toBe("PLACEMENT_REQUIRED");
  });

  const cases = [
    [10, "advanced"],
    [8, "advanced"],
    [7, "intermediate"],
    [5, "intermediate"],
    [4, "beginner"],
  ];
  for (const [correct, level] of cases) {
    it(`${correct} aciertos fijan el nivel ${level}`, async () => {
      const user = await createUser({ native: "en", learning: "es", placed: false, level: null });
      const agent = await loginAgent(app, user);
      const res = await agent
        .post("/api/placement")
        .set(CLIENT_HEADER)
        .send({ answers: await answersWith("es", correct) });
      expect(res.status).toBe(200);
      expect(res.body.data.score).toBe(correct);
      expect(res.body.data.level).toBe(level);
      expect(res.body.data.user.placementCompleted).toBe(true);
      const row = await db("users").where({ id: user.id }).first();
      expect(row.level).toBe(level);
      expect(row.placement_completed_at).not.toBeNull();
    });
  }

  it("rechaza una cantidad de respuestas distinta de 10", async () => {
    const user = await createUser({ placed: false, level: null });
    const agent = await loginAgent(app, user);
    const answers = (await answersWith("en", 9)).slice(0, 9);
    const res = await agent.post("/api/placement").set(CLIENT_HEADER).send({ answers });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rechaza preguntas de otro idioma", async () => {
    const user = await createUser({ native: "es", learning: "en", placed: false, level: null });
    const agent = await loginAgent(app, user);
    const res = await agent
      .post("/api/placement")
      .set(CLIENT_HEADER)
      .send({ answers: await answersWith("es", 10) });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("repetir el test agrega un intento y sobrescribe el nivel", async () => {
    const user = await createUser({ native: "es", learning: "en", placed: false, level: null });
    const agent = await loginAgent(app, user);
    await agent
      .post("/api/placement")
      .set(CLIENT_HEADER)
      .send({ answers: await answersWith("en", 2) });
    const second = await agent
      .post("/api/placement")
      .set(CLIENT_HEADER)
      .send({ answers: await answersWith("en", 9) });
    expect(second.body.data.level).toBe("advanced");
    const attempts = await db("placement_attempts").where({ user_id: user.id }).orderBy("id");
    expect(attempts.map((a) => a.level)).toEqual(["beginner", "advanced"]);
    const row = await db("users").where({ id: user.id }).first();
    expect(row.level).toBe("advanced");
  });

  it("emite placement.completed con userId y nivel", async () => {
    const user = await createUser({ native: "es", learning: "en", placed: false, level: null });
    const agent = await loginAgent(app, user);
    const received = [];
    const listener = (payload) => received.push(payload);
    listeners.push(listener);
    events.on(EVENTS.PLACEMENT_COMPLETED, listener);
    await agent
      .post("/api/placement")
      .set(CLIENT_HEADER)
      .send({ answers: await answersWith("en", 6) });
    expect(received).toEqual([{ userId: user.id, level: "intermediate" }]);
  });
});
