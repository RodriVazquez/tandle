import { beforeAll, describe, expect, it, vi } from "vitest";
import { pickQuestion } from "../ai/question-bank.js";
import { createApp } from "../app.js";
import { config } from "../config.js";
import { db } from "../db.js";
import { localDay } from "../lib/time.js";
import { CLIENT_HEADER, createMatch, createUser, loginAgent, resetUserData } from "./helpers.js";

async function interestId(key) {
  return (await db("interests").where({ key }).first()).id;
}

// Fila de sesión cerrada para poder registrar sugerencias (session_suggestions la referencia).
async function insertSession(matchId, a, b) {
  const now = new Date();
  const inserted = await db("tandem_sessions")
    .insert({
      match_id: matchId,
      inviter_id: a.id,
      invitee_id: b.id,
      first_language: "en",
      second_language: "es",
      started_at: now,
      phase_switch_at: now,
      scheduled_end_at: now,
      ended_at: now,
      end_reason: "completed",
    })
    .returning("*");
  return inserted[0];
}

describe("pickQuestion", () => {
  beforeAll(async () => {
    await resetUserData();
  });

  // helper: nativo de inglés; learner: aprende inglés. Sólo comparten "music".
  async function pair() {
    const helper = await createUser({
      native: "en",
      learning: "es",
      interests: ["music", "books"],
    });
    const learner = await createUser({
      native: "es",
      learning: "en",
      interests: ["music", "food", "art"],
    });
    const matchId = await createMatch(helper, learner);
    return { helper, learner, matchId };
  }

  it("elige del idioma, nivel e interés compartido y no repite mientras queden sin usar", async () => {
    const { helper, learner, matchId } = await pair();
    const session = await insertSession(matchId, helper, learner);
    const music = await interestId("music");
    const filter = { language: "en", level: "intermediate", interest_id: music };
    const available = await db("topic_questions").where(filter).pluck("id");
    expect(available.length).toBeGreaterThanOrEqual(5);

    const picked = [];
    for (let i = 0; i < available.length; i += 1) {
      const question = await pickQuestion({
        matchId,
        language: "en",
        level: "intermediate",
        helperId: helper.id,
        learnerId: learner.id,
      });
      expect(question.level).toBe("intermediate");
      expect(question.interest_key).toBe("music");
      picked.push(question.id);
      // Fechas crecientes y explícitas: la "más vieja" queda determinada.
      await db("session_suggestions").insert({
        session_id: session.id,
        match_id: matchId,
        question_id: question.id,
        helper_id: helper.id,
        created_at: new Date(Date.now() - (available.length - i) * 60 * 1000),
      });
    }
    expect(new Set(picked).size).toBe(available.length);
    expect([...picked].sort()).toEqual([...available].sort());

    // Todas usadas: devuelve la de uso más viejo (la primera elegida).
    const oldest = await pickQuestion({
      matchId,
      language: "en",
      level: "intermediate",
      helperId: helper.id,
      learnerId: learner.id,
    });
    expect(oldest.id).toBe(picked[0]);
  });

  it("sin intereses compartidos usa los del aprendiz", async () => {
    const helper = await createUser({ native: "en", learning: "es", interests: ["sports"] });
    const learner = await createUser({ native: "es", learning: "en", interests: ["science"] });
    const matchId = await createMatch(helper, learner);
    const question = await pickQuestion({
      matchId,
      language: "en",
      level: "advanced",
      helperId: helper.id,
      learnerId: learner.id,
    });
    expect(question.interest_key).toBe("science");
    expect(question.level).toBe("advanced");
  });
});

const TZ = "America/Argentina/Buenos_Aires";
const MINUTE = 60_000;

const ANSWER = {
  question: "Which band would you love to see live?",
  keywords: [
    { word: "band", translation: "banda" },
    { word: "live", translation: "en vivo" },
  ],
};

function fakeClient(response = {}) {
  return {
    messages: {
      create: vi.fn(async () => ({
        content: [{ type: "text", text: JSON.stringify(ANSWER) }],
        stop_reason: "end_turn",
        usage: { input_tokens: 800, output_tokens: 60 },
        ...response,
      })),
    },
  };
}

// Sesión abierta: A aprende inglés y B es nativo de inglés; la primera mitad es en inglés salvo
// que `secondHalf` ponga el cambio de fase en el pasado. Comparten "music".
async function openSession({ plan = "free", secondHalf = false, ended = false } = {}) {
  const a = await createUser({
    native: "es",
    learning: "en",
    level: "beginner",
    timezone: TZ,
    plan,
    interests: ["music", "food", "art"],
  });
  const b = await createUser({
    native: "en",
    learning: "es",
    timezone: TZ,
    interests: ["music", "books", "travel"],
  });
  const matchId = await createMatch(a, b);
  const start = Date.now() - 2 * MINUTE;
  const [session] = await db("tandem_sessions")
    .insert({
      match_id: matchId,
      inviter_id: b.id,
      invitee_id: a.id,
      first_language: "en",
      second_language: "es",
      started_at: new Date(start),
      phase_switch_at: new Date(secondHalf ? start + MINUTE : start + 7 * MINUTE),
      scheduled_end_at: new Date(start + 15 * MINUTE),
      ended_at: ended ? new Date() : null,
      end_reason: ended ? "completed" : null,
    })
    .returning("*");
  await db("session_messages").insert([
    { session_id: session.id, sender_id: b.id, kind: "text", body: "I like rock music" },
    {
      session_id: session.id,
      sender_id: a.id,
      kind: "text",
      body: "Me too, who do you listen to?",
    },
  ]);
  return { a, b, session };
}

const ask = (agent, sessionId) =>
  agent.post("/api/ai/suggestions").set(CLIENT_HEADER).send({ sessionId });
const usageRows = (userId) => db("ai_usage").where({ user_id: userId, kind: "suggestion" });

describe("sugerencias contextuales a pedido", () => {
  beforeAll(async () => {
    await resetUserData();
  });

  it("genera una pregunta en el idioma activo con palabras clave traducidas y descuenta 1", async () => {
    const client = fakeClient();
    const { a, session } = await openSession();
    const agent = await loginAgent(createApp({ aiClient: client }), a);

    const before = await agent.get(`/api/ai/suggestions?sessionId=${session.id}`);
    expect(before.body.data.usage).toEqual({ limit: 1, used: 0, remaining: 1 });
    const res = await ask(agent, session.id);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      suggestion: {
        text: ANSWER.question,
        keywords: ANSWER.keywords,
        language: "en",
        source: "ai",
      },
      usage: { limit: 1, used: 1, remaining: 0 },
    });

    const params = client.messages.create.mock.calls[0][0];
    expect(params.output_config).toMatchObject({ effort: "low", format: { type: "json_schema" } });
    expect(params.system).toContain("practicing English");
    expect(params.system).toContain("translation into Spanish");
    expect(params.system).toMatch(/level in English is\s+beginner/);
    expect(params.system).toContain("Interests they share: Music.");
    expect(params.messages[0].content).toContain(
      "[A] I like rock music\n[B] Me too, who do you listen to?",
    );
    const rows = await usageRows(a.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ session_id: session.id, input_tokens: 800, output_tokens: 60 });
  });

  it("free pide 1 por sesión y plus 3; al pasarse responde LIMIT_REACHED sin llamar al proveedor", async () => {
    const client = fakeClient();
    const app = createApp({ aiClient: client });
    const free = await openSession();
    const freeAgent = await loginAgent(app, free.a);
    expect((await ask(freeAgent, free.session.id)).status).toBe(200);
    const again = await ask(freeAgent, free.session.id);
    expect(again.status).toBe(429);
    expect(again.body.error.code).toBe("LIMIT_REACHED");
    expect(again.body.error.details).toEqual({ limit: 1 });

    // El cupo es por persona y sesión: el compañero tiene el suyo.
    expect((await ask(await loginAgent(app, free.b), free.session.id)).status).toBe(200);

    const plus = await openSession({ plan: "plus" });
    const plusAgent = await loginAgent(app, plus.a);
    for (let i = 0; i < 3; i += 1) {
      expect((await ask(plusAgent, plus.session.id)).status).toBe(200);
    }
    expect((await ask(plusAgent, plus.session.id)).status).toBe(429);
    expect(client.messages.create).toHaveBeenCalledTimes(5);
  });

  it("en la segunda mitad la pide en el otro idioma y traduce al primero", async () => {
    const client = fakeClient();
    const { a, session } = await openSession({ secondHalf: true });
    const agent = await loginAgent(createApp({ aiClient: client }), a);
    const res = await ask(agent, session.id);
    expect(res.body.data.suggestion.language).toBe("es");
    const { system } = client.messages.create.mock.calls[0][0];
    expect(system).toContain("practicing Spanish");
    expect(system).toContain("translation into English");
  });

  it("sin clave, si el proveedor falla o si no hay JSON válido, cae al banco y no descuenta", async () => {
    const failing = {
      messages: {
        create: vi.fn(async () => {
          throw new Error("network down");
        }),
      },
    };
    const garbage = fakeClient({ content: [{ type: "text", text: "no es json" }] });
    const { a, session } = await openSession();
    for (const client of [null, failing, garbage]) {
      const agent = await loginAgent(createApp({ aiClient: client }), a);
      const res = await ask(agent, session.id);
      expect(res.status).toBe(200);
      expect(res.body.data.suggestion).toMatchObject({
        keywords: [],
        language: "en",
        source: "bank",
      });
      const question = await db("topic_questions")
        .where({ text: res.body.data.suggestion.text })
        .first();
      expect(question).toMatchObject({ language: "en", level: "beginner" });
      expect(res.body.data.usage).toEqual({ limit: 1, used: 0, remaining: 1 });
    }
    expect(await usageRows(a.id)).toHaveLength(0);
    expect(await db("session_suggestions").where({ session_id: session.id })).toHaveLength(3);
  });

  it("con el tope global del día alcanzado usa el banco sin llamar al proveedor", async () => {
    const client = fakeClient();
    const { a, session } = await openSession();
    const filler = await createUser({ timezone: TZ });
    await db("ai_usage").insert(
      Array.from({ length: config.ai.globalDailySuggestionCap }, () => ({
        user_id: filler.id,
        kind: "suggestion",
        local_day: localDay(new Date(), TZ),
      })),
    );
    const agent = await loginAgent(createApp({ aiClient: client }), a);
    const res = await ask(agent, session.id);
    expect(res.status).toBe(200);
    expect(res.body.data.suggestion.source).toBe("bank");
    expect(client.messages.create).not.toHaveBeenCalled();
    await db("ai_usage").where({ user_id: filler.id }).delete();
  });

  it("rechaza a quien no participa y las sesiones terminadas", async () => {
    const client = fakeClient();
    const app = createApp({ aiClient: client });
    const { session } = await openSession();
    const outsider = await loginAgent(app, await createUser({ timezone: TZ }));
    const foreign = await ask(outsider, session.id);
    expect(foreign.status).toBe(403);
    expect(foreign.body.error.code).toBe("FORBIDDEN");
    const status = await outsider.get(`/api/ai/suggestions?sessionId=${session.id}`);
    expect(status.status).toBe(403);
    expect(status.body.error.code).toBe("FORBIDDEN");

    const closed = await openSession({ ended: true });
    const finished = await ask(await loginAgent(app, closed.a), closed.session.id);
    expect(finished.status).toBe(409);
    expect(finished.body.error.code).toBe("SESSION_ENDED");
    expect(client.messages.create).not.toHaveBeenCalled();
  });
});
