import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { db } from "../db.js";
import { review } from "../flashcards/sm2.js";
import { EVENTS, events } from "../lib/events.js";
import { localDay, nextLocalMidnight, startOfLocalDay } from "../lib/time.js";
import { CLIENT_HEADER, createUser, loginAgent, resetUserData } from "./helpers.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const NEW = { ease: 2.5, intervalDays: 0, repetitions: 0 };
const NOW = new Date("2026-10-10T15:00:00Z");

describe("SM-2 simplificado", () => {
  it("valores de referencia desde una tarjeta nueva", () => {
    const good = review(NEW, "good", NOW);
    expect(good.ease).toBeCloseTo(2.5);
    expect(good).toMatchObject({ intervalDays: 1, repetitions: 1 });
    expect(good.dueAt.toISOString()).toBe("2026-10-11T15:00:00.000Z");

    const easy = review(NEW, "easy", NOW);
    expect(easy.ease).toBeCloseTo(2.6);
    expect(easy.intervalDays).toBe(1);

    const hard = review(NEW, "hard", NOW);
    expect(hard.ease).toBeCloseTo(2.36);
    expect(hard.intervalDays).toBe(1);

    const again = review(NEW, "again", NOW);
    expect(again.ease).toBeCloseTo(1.96);
    expect(again).toMatchObject({ intervalDays: 1, repetitions: 0 });
  });

  it("tres good seguidos dan intervalos 1, 6 y 15", () => {
    let state = NEW;
    const intervals = [];
    for (let i = 0; i < 3; i += 1) {
      state = review(state, "good", NOW);
      intervals.push(state.intervalDays);
    }
    expect(intervals).toEqual([1, 6, 15]);
  });

  it("again reinicia las repeticiones y el ease no baja de 1.3", () => {
    const floor = review({ ease: 1.3, intervalDays: 15, repetitions: 3 }, "again", NOW);
    expect(floor.ease).toBeCloseTo(1.3);
    expect(floor).toMatchObject({ intervalDays: 1, repetitions: 0 });
  });
});

describe("día local", () => {
  const tz = "America/Argentina/Buenos_Aires";

  it("UTC−3: las 02:00Z todavía son el día anterior", () => {
    const date = new Date("2026-10-11T02:00:00Z");
    expect(localDay(date, tz)).toBe("2026-10-10");
    expect(startOfLocalDay(date, tz).toISOString()).toBe("2026-10-10T03:00:00.000Z");
    expect(nextLocalMidnight(date, tz).toISOString()).toBe("2026-10-11T03:00:00.000Z");
  });

  it("respeta el cambio de horario (Madrid, fin del horario de verano)", () => {
    const date = new Date("2026-10-25T12:00:00Z");
    expect(localDay(date, "Europe/Madrid")).toBe("2026-10-25");
    expect(startOfLocalDay(date, "Europe/Madrid").toISOString()).toBe("2026-10-24T22:00:00.000Z");
    expect(nextLocalMidnight(date, "Europe/Madrid").toISOString()).toBe("2026-10-25T23:00:00.000Z");
  });
});

describe("API de tarjetas", () => {
  let app;
  const reviewed = [];
  const onReviewed = (payload) => reviewed.push(payload);

  beforeAll(async () => {
    await resetUserData();
    app = createApp();
    events.on(EVENTS.FLASHCARD_REVIEWED, onReviewed);
  });

  afterAll(() => {
    events.off(EVENTS.FLASHCARD_REVIEWED, onReviewed);
  });

  const cardsOf = (language) => db("flashcards").where({ language }).orderBy("id");

  it("usuario nuevo: 10 tarjetas nuevas de su idioma y ninguna vencida", async () => {
    const user = await createUser({ native: "es", learning: "en" });
    const agent = await loginAgent(app, user);
    const res = await agent.get("/api/flashcards/queue");
    expect(res.status).toBe(200);
    const { due, fresh, newRemaining } = res.body.data;
    expect(due).toEqual([]);
    expect(newRemaining).toBe(10);
    expect(fresh).toHaveLength(10);
    for (const card of fresh) {
      expect(card.language).toBe("en");
      expect(card).toHaveProperty("word");
      expect(card).toHaveProperty("translation");
    }
  });

  it("las vencidas salen primero, en `due`", async () => {
    const user = await createUser({ native: "en", learning: "es" });
    const [card] = await cardsOf("es");
    await db("flashcard_states").insert({
      user_id: user.id,
      card_id: card.id,
      interval_days: 1,
      repetitions: 1,
      due_at: new Date(Date.now() - 60_000),
      introduced_at: new Date(Date.now() - 3 * DAY_MS),
    });
    const agent = await loginAgent(app, user);
    const { due, fresh, newRemaining } = (await agent.get("/api/flashcards/queue")).body.data;
    expect(due.map((c) => c.id)).toEqual([card.id]);
    expect(fresh.map((c) => c.id)).not.toContain(card.id);
    expect(newRemaining).toBe(10);
  });

  it("tras introducir 10 hoy no hay más nuevas", async () => {
    const user = await createUser({ native: "es", learning: "en" });
    const cards = (await cardsOf("en")).slice(0, 10);
    await db("flashcard_states").insert(
      cards.map((card) => ({
        user_id: user.id,
        card_id: card.id,
        due_at: new Date(Date.now() + DAY_MS),
      })),
    );
    const agent = await loginAgent(app, user);
    const { due, fresh, newRemaining } = (await agent.get("/api/flashcards/queue")).body.data;
    expect(due).toEqual([]);
    expect(fresh).toEqual([]);
    expect(newRemaining).toBe(0);
  });

  it("review crea el estado, guarda el repaso, emite el evento y lo actualiza después", async () => {
    const user = await createUser({ native: "es", learning: "en" });
    const agent = await loginAgent(app, user);
    const [card] = await cardsOf("en");

    const first = await agent
      .post(`/api/flashcards/${card.id}/review`)
      .set(CLIENT_HEADER)
      .send({ grade: "good" });
    expect(first.status).toBe(200);
    expect(first.body.data.intervalDays).toBe(1);
    expect(new Date(first.body.data.dueAt).getTime()).toBeGreaterThan(Date.now());
    const state = await db("flashcard_states")
      .where({ user_id: user.id, card_id: card.id })
      .first();
    expect(state).toMatchObject({ repetitions: 1, interval_days: 1 });
    const reviews = await db("flashcard_reviews").where({ user_id: user.id, card_id: card.id });
    expect(reviews).toHaveLength(1);
    expect(reviews[0].grade).toBe("good");
    expect(reviewed).toContainEqual({ userId: user.id, cardId: card.id, grade: "good" });

    const second = await agent
      .post(`/api/flashcards/${card.id}/review`)
      .set(CLIENT_HEADER)
      .send({ grade: "good" });
    expect(second.body.data.intervalDays).toBe(6);
    const updated = await db("flashcard_states")
      .where({ user_id: user.id, card_id: card.id })
      .first();
    expect(updated.repetitions).toBe(2);
    expect(updated.introduced_at.getTime()).toBe(state.introduced_at.getTime());
    expect(await db("flashcard_reviews").where({ user_id: user.id })).toHaveLength(2);
  });

  it("calificación inválida 422; tarjeta de otro idioma o inexistente 404", async () => {
    const user = await createUser({ native: "es", learning: "en" });
    const agent = await loginAgent(app, user);
    const [enCard] = await cardsOf("en");
    const [esCard] = await cardsOf("es");

    const bad = await agent
      .post(`/api/flashcards/${enCard.id}/review`)
      .set(CLIENT_HEADER)
      .send({ grade: "meh" });
    expect(bad.status).toBe(422);
    expect(bad.body.error.code).toBe("VALIDATION_ERROR");

    for (const id of [esCard.id, 999999]) {
      const res = await agent
        .post(`/api/flashcards/${id}/review`)
        .set(CLIENT_HEADER)
        .send({ grade: "good" });
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");
    }
    expect(await db("flashcard_reviews").where({ user_id: user.id })).toHaveLength(0);
  });
});
