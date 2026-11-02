import { readdirSync } from "node:fs";
import path from "node:path";
import { io as ioClient } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { config } from "../config.js";
import { db } from "../db.js";
import {
  CLIENT_HEADER,
  createMatch,
  createUser,
  loginAgent,
  loginCookie,
  resetUserData,
  startRealtimeServer,
  waitForEvent,
} from "./helpers.js";

const voiceDir = path.resolve(config.uploadDir, "voice");

function voiceFiles() {
  try {
    return readdirSync(voiceDir);
  } catch {
    return [];
  }
}

describe("notas de voz en sesiones extendidas", () => {
  let server;
  const sockets = [];

  beforeAll(async () => {
    await resetUserData();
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

  // Sesión creada por el motor (los sockets quedan en la sala) y marcada extendida por SQL.
  async function openSession({ extended = true } = {}) {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const matchId = await createMatch(a, b);
    const socketA = await connect(a);
    const socketB = await connect(b);
    const { sessions } = server.app.locals.realtime;
    const row = await sessions.startSession({ matchId, inviterId: a.id, inviteeId: b.id });
    if (extended) {
      await db("tandem_sessions").where({ id: row.id }).update({ extended: true });
    }
    const agentA = await loginAgent(server.app, a);
    return { a, b, socketA, socketB, agentA, sessionId: row.id };
  }

  function upload(agent, sessionId, { bytes = 1024, type = "audio/webm", durationMs = 1500 } = {}) {
    return agent
      .post(`/api/sessions/${sessionId}/voice`)
      .set(CLIENT_HEADER)
      .field("durationMs", String(durationMs))
      .attach("audio", Buffer.alloc(bytes, 7), { filename: "nota.webm", contentType: type });
  }

  it("guarda la nota, la emite a los dos y sólo los participantes la descargan", async () => {
    const { b, socketA, socketB, agentA, sessionId } = await openSession();
    const toA = waitForEvent(socketA, "session:message");
    const toB = waitForEvent(socketB, "session:message");

    const res = await upload(agentA, sessionId, { type: "audio/webm;codecs=opus" });
    expect(res.status).toBe(201);
    const { message } = res.body.data;
    expect(message).toMatchObject({
      kind: "voice",
      audioMime: "audio/webm",
      audioDurationMs: 1500,
    });
    expect((await toA).message.id).toBe(message.id);
    expect((await toB).message.id).toBe(message.id);
    const rows = await db("session_messages").where({ session_id: sessionId, kind: "voice" });
    expect(rows).toHaveLength(1);

    const agentB = await loginAgent(server.app, b);
    const audio = await agentB.get(`/api/sessions/${sessionId}/voice/${message.id}`);
    expect(audio.status).toBe(200);
    expect(audio.headers["content-type"]).toMatch(/^audio\/webm/);

    const outsider = await loginAgent(server.app, await createUser());
    const denied = await outsider.get(`/api/sessions/${sessionId}/voice/${message.id}`);
    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe("FORBIDDEN");

    const missing = await agentB.get(`/api/sessions/${sessionId}/voice/999999999`);
    expect(missing.status).toBe(404);
  });

  it("acepta audio/ogg y audio/mp4 (Safari)", async () => {
    const { agentA, sessionId } = await openSession();
    expect((await upload(agentA, sessionId, { type: "audio/ogg" })).status).toBe(201);
    expect((await upload(agentA, sessionId, { type: "audio/mp4" })).status).toBe(201);
  });

  it("acepta notas desde el inicio, sin extender la sesión", async () => {
    const { agentA, sessionId } = await openSession({ extended: false });
    const res = await upload(agentA, sessionId);
    expect(res.status).toBe(201);
    expect(res.body.data.message.kind).toBe("voice");
  });

  it("rechaza sin guardar nada: terminada, tipo, tamaño, duración y ajenos", async () => {
    const before = voiceFiles().length;
    const locked = await openSession({ extended: false });
    await db("tandem_sessions")
      .where({ id: locked.sessionId })
      .update({ ended_at: db.fn.now(), end_reason: "completed" });
    const lockedRes = await upload(locked.agentA, locked.sessionId);
    expect(lockedRes.status).toBe(403);
    expect(lockedRes.body.error.code).toBe("VOICE_LOCKED");

    const { agentA, sessionId } = await openSession();
    const wav = await upload(agentA, sessionId, { type: "audio/wav" });
    expect(wav.status).toBe(415);
    expect(wav.body.error.code).toBe("UNSUPPORTED_MEDIA");

    const big = await upload(agentA, sessionId, { bytes: config.uploads.maxBytes + 1 });
    expect(big.status).toBe(413);
    expect(big.body.error.code).toBe("PAYLOAD_TOO_LARGE");

    const long = await upload(agentA, sessionId, { durationMs: config.uploads.maxVoiceMs + 1 });
    expect(long.status).toBe(422);
    expect(long.body.error.code).toBe("VALIDATION_ERROR");

    const outsider = await loginAgent(server.app, await createUser());
    const foreign = await upload(outsider, sessionId);
    expect(foreign.status).toBe(403);
    expect(foreign.body.error.code).toBe("FORBIDDEN");

    expect(voiceFiles().length).toBe(before);
    const rows = await db("session_messages").where({ session_id: sessionId, kind: "voice" });
    expect(rows).toHaveLength(0);
  });
});
