import { beforeAll, describe, expect, it, vi } from "vitest";
import { REFUSAL_TEXT } from "../ai/tutor.js";
import { createApp } from "../app.js";
import { db } from "../db.js";
import { localDay, nextLocalMidnight } from "../lib/time.js";
import { CLIENT_HEADER, createUser, loginAgent, resetUserData } from "./helpers.js";

const TZ = "America/Argentina/Buenos_Aires";

function fakeClient(overrides = {}) {
  return {
    messages: {
      create: vi.fn(async () => ({
        content: [{ type: "text", text: "Great! What music do you like?" }],
        stop_reason: "end_turn",
        usage: { input_tokens: 12, output_tokens: 8 },
        ...overrides,
      })),
    },
  };
}

async function setup(options = {}, client = fakeClient()) {
  const app = createApp({ aiClient: client });
  const user = await createUser({ native: "es", learning: "en", timezone: TZ, ...options });
  return { app, client, user, agent: await loginAgent(app, user) };
}

const start = (agent) => agent.post("/api/ai/sessions").set(CLIENT_HEADER).send({});
const send = (agent, id, content) =>
  agent.post(`/api/ai/sessions/${id}/messages`).set(CLIENT_HEADER).send({ content });

async function insertTodaySessions(user, count) {
  const day = localDay(new Date(), TZ);
  const rows = Array.from({ length: count }, () => ({ user_id: user.id, local_day: day }));
  await db("ai_sessions").insert(rows);
}

describe("API del tutor IA con límites", () => {
  beforeAll(async () => {
    await resetUserData();
  });

  it("arma el system con idioma, nivel e intereses y guarda los dos mensajes", async () => {
    const { client, user, agent } = await setup({ level: "intermediate" });
    const status = await agent.get("/api/ai/status");
    expect(status.body.data).toMatchObject({ remainingToday: 2, dailyLimit: 2 });

    const started = await start(agent);
    expect(started.status).toBe(201);
    const { session } = started.body.data;
    expect(session).toMatchObject({ userMessageCount: 0, maxUserMessages: 3, endedAt: null });

    const res = await send(agent, session.id, "I like to listen music");
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ reply: "Great! What music do you like?", closed: false });

    const params = client.messages.create.mock.calls[0][0];
    const interests = await db("user_interests as ui")
      .join("interests as i", "i.id", "ui.interest_id")
      .where("ui.user_id", user.id)
      .pluck("i.name_en");
    expect(params.system).toContain("learning English at the intermediate level");
    for (const name of interests) {
      expect(params.system).toContain(name);
    }
    expect(params.system).not.toContain("[[");
    expect(params.messages.at(-1)).toEqual({ role: "user", content: "I like to listen music" });

    const messages = await db("ai_messages").where({ ai_session_id: session.id }).orderBy("id");
    expect(messages.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(messages[1]).toMatchObject({
      input_tokens: 12,
      output_tokens: 8,
      stop_reason: "end_turn",
    });
    const row = await db("ai_sessions").where({ id: session.id }).first();
    expect(row).toMatchObject({ user_message_count: 1, input_tokens: 12, output_tokens: 8 });
    expect((await agent.get("/api/ai/status")).body.data.remainingToday).toBe(1);
  });

  it("free con 2 sesiones hoy recibe 429 con resetAt a la medianoche local, sin llamar al cliente", async () => {
    const { client, user, agent } = await setup();
    await insertTodaySessions(user, 2);
    const res = await start(agent);
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("LIMIT_REACHED");
    const expected = nextLocalMidnight(new Date(), TZ).toISOString();
    expect(res.body.error.details.resetAt).toBe(expected);
    expect(client.messages.create).not.toHaveBeenCalled();
    expect((await agent.get("/api/ai/status")).body.data).toMatchObject({
      remainingToday: 0,
      resetAt: expected,
    });
  });

  it("plus puede empezar una tercera sesión", async () => {
    const { user, agent } = await setup({ plan: "plus" });
    await insertTodaySessions(user, 2);
    expect((await start(agent)).status).toBe(201);
    expect((await agent.get("/api/ai/status")).body.data.dailyLimit).toBe(10);
  });

  it("con el tope global del día UTC alcanzado, cualquiera recibe 429", async () => {
    const filler = await createUser({ timezone: TZ });
    await db("ai_sessions").insert(
      Array.from({ length: 150 }, () => ({
        user_id: filler.id,
        local_day: localDay(new Date(), TZ),
      })),
    );
    const { client, agent } = await setup();
    const res = await start(agent);
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("LIMIT_REACHED");
    const resetAt = new Date(res.body.error.details.resetAt);
    expect(resetAt.getUTCHours()).toBe(0);
    expect(resetAt.getTime()).toBeGreaterThan(Date.now());
    expect(client.messages.create).not.toHaveBeenCalled();
    await db("ai_sessions").where({ user_id: filler.id }).delete();
  });

  it("después de 3 mensajes la sesión se cierra y el 4.º da 409", async () => {
    const { agent } = await setup();
    const { session } = (await start(agent)).body.data;
    for (let i = 1; i <= 3; i += 1) {
      const res = await send(agent, session.id, `Message ${i}`);
      expect(res.status).toBe(200);
      expect(res.body.data.closed).toBe(i === 3);
    }
    const fourth = await send(agent, session.id, "Message 4");
    expect(fourth.status).toBe(409);
    expect(fourth.body.error.code).toBe("AI_SESSION_CLOSED");
    const row = await db("ai_sessions").where({ id: session.id }).first();
    expect(row).toMatchObject({ end_reason: "message_limit", user_message_count: 3 });
  });

  it("una sesión que superó el tiempo máximo se cierra con time_limit y responde 409", async () => {
    const { client, agent } = await setup();
    const { session } = (await start(agent)).body.data;
    await db("ai_sessions")
      .where({ id: session.id })
      .update({ started_at: db.raw("now() - interval '2 hours'") });
    const res = await send(agent, session.id, "Hello?");
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("AI_SESSION_CLOSED");
    expect((await db("ai_sessions").where({ id: session.id }).first()).end_reason).toBe(
      "time_limit",
    );
    expect(client.messages.create).not.toHaveBeenCalled();
  });

  it("un refusal guarda y devuelve el texto amable en el idioma que aprende", async () => {
    const client = fakeClient({ content: [], stop_reason: "refusal" });
    const { agent } = await setup({}, client);
    const { session } = (await start(agent)).body.data;
    const res = await send(agent, session.id, "Something off-topic");
    expect(res.status).toBe(200);
    expect(res.body.data.reply).toBe(REFUSAL_TEXT.en);
    const saved = await db("ai_messages").where({ ai_session_id: session.id, role: "assistant" });
    expect(saved[0]).toMatchObject({ content: REFUSAL_TEXT.en, stop_reason: "refusal" });
  });

  it("si el proveedor falla da 503 y el mensaje no consume el cupo", async () => {
    const client = {
      messages: {
        create: vi.fn(async () => {
          throw new Error("network down");
        }),
      },
    };
    const { agent } = await setup({}, client);
    const { session } = (await start(agent)).body.data;
    const res = await send(agent, session.id, "Hi");
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe("AI_UNAVAILABLE");
    const row = await db("ai_sessions").where({ id: session.id }).first();
    expect(row.user_message_count).toBe(0);
    expect(await db("ai_messages").where({ ai_session_id: session.id })).toHaveLength(0);
  });

  it("terminar es idempotente, emite una vez y otra persona recibe 404", async () => {
    const { agent } = await setup();
    const { session } = (await start(agent)).body.data;
    const first = await agent.post(`/api/ai/sessions/${session.id}/end`).set(CLIENT_HEADER);
    expect(first.status).toBe(200);
    expect(first.body.data.session.endReason).toBe("user");
    const again = await agent.post(`/api/ai/sessions/${session.id}/end`).set(CLIENT_HEADER);
    expect(again.body.data.session.endReason).toBe("user");
    const other = await setup();
    expect((await send(other.agent, session.id, "hi")).status).toBe(404);
    expect((await send(agent, session.id, "")).status).toBe(422);
  });

  it("sin cliente responde 503 antes de mirar los límites", async () => {
    const { agent } = await setup({}, null);
    const res = await start(agent);
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe("AI_UNAVAILABLE");

    const capped = await setup({}, null);
    await insertTodaySessions(capped.user, 2);
    const limited = await start(capped.agent);
    expect(limited.status).toBe(503);
    expect(limited.body.error.code).toBe("AI_UNAVAILABLE");
  });
});
