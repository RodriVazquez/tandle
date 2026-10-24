import { io as ioClient } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { config } from "../config.js";
import { db } from "../db.js";
import { pickQuestion } from "../realtime/suggestions.js";
import {
  createMatch,
  createUser,
  loginCookie,
  resetUserData,
  startRealtimeServer,
  waitForEvent,
} from "./helpers.js";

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

describe("sugerencias en la sesión", () => {
  let server;
  const sockets = [];

  beforeAll(async () => {
    server = await startRealtimeServer();
  });

  afterAll(async () => {
    for (const socket of sockets) {
      socket.close();
    }
    await server.close();
  });

  async function connect(user) {
    const cookie = await loginCookie(server.app, user);
    const socket = ioClient(server.url, {
      extraHeaders: { cookie },
      reconnection: false,
      forceNew: true,
    });
    sockets.push(socket);
    await waitForEvent(socket, "presence:snapshot");
    return socket;
  }

  // Cola de sugerencias de un socket: guarda las que llegan aunque nadie las esté esperando.
  function suggestionsOf(socket) {
    const queue = [];
    const waiting = [];
    socket.on("session:suggestion", (payload) => {
      const resolve = waiting.shift();
      if (resolve) {
        resolve(payload);
      } else {
        queue.push(payload);
      }
    });
    return {
      queue,
      next: () =>
        queue.length > 0
          ? Promise.resolve(queue.shift())
          : new Promise((resolve) => waiting.push(resolve)),
    };
  }

  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  it("sólo el helper recibe sugerencias: al iniciar, por inactividad y al cambiar de fase", async () => {
    // A invita (es → en), B es invitado (en → es): la fase 1 es en "es", ayuda A (nativo de es).
    const a = await createUser({ native: "es", learning: "en", interests: ["music", "travel"] });
    const b = await createUser({ native: "en", learning: "es", interests: ["music", "food"] });
    const matchId = await createMatch(a, b);
    const socketA = await connect(a);
    const socketB = await connect(b);
    const toA = suggestionsOf(socketA);
    const toB = suggestionsOf(socketB);

    const { sessions } = server.app.locals.realtime;
    const row = await sessions.startSession({ matchId, inviterId: a.id, inviteeId: b.id });

    const first = await toA.next();
    expect(first).toMatchObject({ sessionId: row.id, language: "es" });
    expect(first.question.level).toBe(b.level);
    expect(first.question.interestKey).toBe("music");
    await pause(1000);
    expect(toB.queue).toHaveLength(0);

    // Sin mensajes durante SUGGESTION_IDLE_SEC llega otra al mismo helper.
    const idle = await toA.next();
    expect(idle.language).toBe("es");
    expect(idle.question.id).not.toBe(first.question.id);

    // Al cambiar de fase el helper pasa a ser B (nativo de en).
    const phase2 = await toB.next();
    expect(phase2.language).toBe("en");
    const stored = await db("session_suggestions").where({ session_id: row.id });
    expect(stored.length).toBeGreaterThanOrEqual(3);

    await new Promise((resolve) => socketA.emit("session:leave", { sessionId: row.id }, resolve));
  });

  it("session:suggest del aprendiz responde NOT_HELPER", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const matchId = await createMatch(a, b);
    const socketA = await connect(a);
    const socketB = await connect(b);
    const { sessions } = server.app.locals.realtime;
    const row = await sessions.startSession({ matchId, inviterId: a.id, inviteeId: b.id });

    const emit = (socket) =>
      new Promise((resolve) => socket.emit("session:suggest", { sessionId: row.id }, resolve));
    expect(await emit(socketB)).toEqual({ ok: false, error: { code: "NOT_HELPER" } });
    expect(await emit(socketA)).toEqual({ ok: true });
    expect(config.timings.suggestionIdleSec).toBeGreaterThan(0);

    await new Promise((resolve) => socketA.emit("session:leave", { sessionId: row.id }, resolve));
  });
});
