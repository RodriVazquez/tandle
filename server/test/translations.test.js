import { beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { config } from "../config.js";
import { db } from "../db.js";
import { localDay, nextLocalMidnight } from "../lib/time.js";
import { CLIENT_HEADER, createMatch, createUser, loginAgent, resetUserData } from "./helpers.js";

const TZ = "America/Argentina/Buenos_Aires";
const MINUTE = 60_000;

const ANSWER = { translation: "orilla", note: "Acá se refiere al borde del río." };

function fakeClient(response = {}) {
  return {
    messages: {
      create: vi.fn(async () => ({
        content: [{ type: "text", text: JSON.stringify(ANSWER) }],
        stop_reason: "end_turn",
        usage: { input_tokens: 600, output_tokens: 40 },
        ...response,
      })),
    },
  };
}

// Sesión abierta entre un hispanohablante (el que traduce) y un angloparlante, con tres mensajes.
async function openSession({ ended = false, plan = "free" } = {}) {
  const learner = await createUser({ native: "es", learning: "en", timezone: TZ, plan });
  const partner = await createUser({ native: "en", learning: "es", timezone: TZ });
  const matchId = await createMatch(learner, partner);
  const start = Date.now() - 2 * MINUTE;
  const [session] = await db("tandem_sessions")
    .insert({
      match_id: matchId,
      inviter_id: learner.id,
      invitee_id: partner.id,
      first_language: "en",
      second_language: "es",
      started_at: new Date(start),
      phase_switch_at: new Date(start + 7 * MINUTE),
      scheduled_end_at: new Date(start + 15 * MINUTE),
      ended_at: ended ? new Date() : null,
      end_reason: ended ? "completed" : null,
    })
    .returning("*");
  const messages = await db("session_messages")
    .insert([
      { session_id: session.id, sender_id: learner.id, kind: "text", body: "I went fishing" },
      { session_id: session.id, sender_id: partner.id, kind: "text", body: "Where did you go?" },
      { session_id: session.id, sender_id: learner.id, kind: "text", body: "To the river bank" },
    ])
    .returning("*");
  return { learner, partner, session, messages };
}

function translate(agent, body) {
  return agent.post("/api/ai/translations").set(CLIENT_HEADER).send(body);
}

const usageRows = (userId) => db("ai_usage").where({ user_id: userId, kind: "translation" });

describe("traducciones contextuales en la sesión", () => {
  beforeAll(async () => {
    await resetUserData();
  });

  it("traduce una palabra con el contexto de la base, en el idioma nativo, y cuenta el uso", async () => {
    const client = fakeClient();
    const app = createApp({ aiClient: client });
    const { learner, session, messages } = await openSession();
    const agent = await loginAgent(app, learner);
    const target = messages[2];

    const res = await translate(agent, {
      sessionId: session.id,
      messageId: target.id,
      text: "bank",
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ text: "bank", ...ANSWER });
    expect(res.body.data.usage).toMatchObject({ dailyLimit: 10, remainingToday: 9 });

    const params = client.messages.create.mock.calls[0][0];
    expect(params.model).toBe(config.ai.model);
    expect(params.output_config).toMatchObject({
      effort: "low",
      format: { type: "json_schema" },
    });
    expect(params.system).toContain("Spanish");
    const content = params.messages[0].content;
    expect(content).toContain("[Student] I went fishing\n[Partner] Where did you go?");
    expect(content).toContain("Message the text comes from:\nTo the river bank");
    expect(content).toContain("Text to translate:\nbank");

    const rows = await usageRows(learner.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ session_id: session.id, input_tokens: 600, output_tokens: 40 });
  });

  it("sin texto traduce el mensaje entero", async () => {
    const client = fakeClient();
    const { learner, session, messages } = await openSession();
    const agent = await loginAgent(createApp({ aiClient: client }), learner);
    const res = await translate(agent, { sessionId: session.id, messageId: messages[1].id });
    expect(res.status).toBe(200);
    expect(res.body.data.text).toBe("Where did you go?");
    expect(client.messages.create.mock.calls[0][0].messages[0].content).toContain(
      "Text to translate:\nWhere did you go?",
    );
  });

  it("rechaza sin llamar al proveedor ni contar: ajeno, terminada, mensaje, texto y sin clave", async () => {
    const client = fakeClient();
    const app = createApp({ aiClient: client });
    const { learner, session, messages } = await openSession();
    const agent = await loginAgent(app, learner);

    const outsider = await loginAgent(app, await createUser({ timezone: TZ }));
    const foreign = await translate(outsider, { sessionId: session.id, messageId: messages[0].id });
    expect(foreign.status).toBe(403);
    expect(foreign.body.error.code).toBe("FORBIDDEN");

    const other = await openSession();
    const wrongMessage = await translate(agent, {
      sessionId: session.id,
      messageId: other.messages[0].id,
    });
    expect(wrongMessage.status).toBe(404);
    expect(wrongMessage.body.error.code).toBe("NOT_FOUND");

    const notInMessage = await translate(agent, {
      sessionId: session.id,
      messageId: messages[0].id,
      text: "banana",
    });
    expect(notInMessage.status).toBe(422);
    expect(notInMessage.body.error.code).toBe("VALIDATION_ERROR");

    const noKey = await loginAgent(createApp({ aiClient: null }), learner);
    const missing = await translate(noKey, { sessionId: session.id, messageId: messages[0].id });
    expect(missing.status).toBe(503);
    expect(missing.body.error.code).toBe("AI_UNAVAILABLE");

    expect(client.messages.create).not.toHaveBeenCalled();
    expect(await usageRows(learner.id)).toHaveLength(0);
  });

  it("también traduce mensajes de una sesión terminada (historial con un amigo)", async () => {
    const client = fakeClient();
    const app = createApp({ aiClient: client });
    const { learner, session, messages } = await openSession({ ended: true });
    const agent = await loginAgent(app, learner);
    const res = await translate(agent, { sessionId: session.id, messageId: messages[1].id });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject(ANSWER);
    expect(await usageRows(learner.id)).toHaveLength(1);
  });

  it("si el proveedor falla, declina o no devuelve JSON válido, responde 503 y no descuenta", async () => {
    const failing = {
      messages: {
        create: vi.fn(async () => {
          throw new Error("network down");
        }),
      },
    };
    const refusal = fakeClient({ stop_reason: "refusal", content: [] });
    const garbage = fakeClient({ content: [{ type: "text", text: "no es json" }] });
    const { learner, session, messages } = await openSession();
    for (const client of [failing, refusal, garbage]) {
      const agent = await loginAgent(createApp({ aiClient: client }), learner);
      const res = await translate(agent, { sessionId: session.id, messageId: messages[0].id });
      expect(res.status).toBe(503);
      expect(res.body.error.code).toBe("AI_UNAVAILABLE");
    }
    expect(await usageRows(learner.id)).toHaveLength(0);
  });

  it("free llega a 10 por día y plus a 50; el estado lo informa", async () => {
    const client = fakeClient();
    const app = createApp({ aiClient: client });
    const day = localDay(new Date(), TZ);
    const fill = (userId, count) =>
      db("ai_usage").insert(
        Array.from({ length: count }, () => ({
          user_id: userId,
          kind: "translation",
          local_day: day,
        })),
      );

    const free = await openSession();
    await fill(free.learner.id, 10);
    const freeAgent = await loginAgent(app, free.learner);
    const blocked = await translate(freeAgent, {
      sessionId: free.session.id,
      messageId: free.messages[0].id,
    });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("LIMIT_REACHED");
    expect(blocked.body.error.details.resetAt).toBe(
      nextLocalMidnight(new Date(), TZ).toISOString(),
    );
    const status = await freeAgent.get("/api/ai/status");
    expect(status.body.data.translations).toMatchObject({ dailyLimit: 10, remainingToday: 0 });

    const plus = await openSession({ plan: "plus" });
    await fill(plus.learner.id, 10);
    const plusAgent = await loginAgent(app, plus.learner);
    const allowed = await translate(plusAgent, {
      sessionId: plus.session.id,
      messageId: plus.messages[0].id,
    });
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.usage).toMatchObject({ dailyLimit: 50, remainingToday: 39 });
    expect(client.messages.create).toHaveBeenCalledTimes(1);
  });

  it("el tope global del día frena a todos sin llamar al proveedor", async () => {
    const client = fakeClient();
    const { learner, session, messages } = await openSession();
    const filler = await createUser({ timezone: TZ });
    await db("ai_usage").insert(
      Array.from({ length: config.ai.globalDailyTranslationCap }, () => ({
        user_id: filler.id,
        kind: "translation",
        local_day: localDay(new Date(), TZ),
      })),
    );
    const agent = await loginAgent(createApp({ aiClient: client }), learner);
    const res = await translate(agent, { sessionId: session.id, messageId: messages[0].id });
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("LIMIT_REACHED");
    expect(client.messages.create).not.toHaveBeenCalled();
    await db("ai_usage").where({ user_id: filler.id }).delete();
  });
});
