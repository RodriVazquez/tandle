import { io as ioClient } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { config } from "../config.js";
import { db } from "../db.js";
import {
  createMatch,
  createUser,
  loginCookie,
  resetUserData,
  startRealtimeServer,
  waitForEvent,
} from "./helpers.js";

// Tiempos de test (vitest.config.js): sesión 6 s, ventana de extensión 2 s.
const sessionMs = config.timings.sessionDurationSec * 1000;
const windowMs = config.timings.extensionWindowSec * 1000;
const promptTimeout = sessionMs + 4000;

describe("extensión de la sesión por acuerdo mutuo", () => {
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

  const emit = (socket, event, payload) =>
    new Promise((resolve) => socket.emit(event, payload, resolve));

  async function openSession() {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const matchId = await createMatch(a, b);
    const socketA = await connect(a);
    const socketB = await connect(b);
    const { sessions } = server.app.locals.realtime;
    const row = await sessions.startSession({ matchId, inviterId: a.id, inviteeId: b.id });
    return { socketA, socketB, sessionId: row.id };
  }

  const endReason = async (sessionId) =>
    (await db("tandem_sessions").where({ id: sessionId }).first()).end_reason;

  it("con los dos conectados se propone extender, y si ambos aceptan la sesión sigue", async () => {
    const { socketA, socketB, sessionId } = await openSession();
    const [promptA, promptB] = await Promise.all([
      waitForEvent(socketA, "session:extend-prompt", promptTimeout),
      waitForEvent(socketB, "session:extend-prompt", promptTimeout),
    ]);
    expect(promptA.sessionId).toBe(sessionId);
    expect(promptB.deadline).toBe(promptA.deadline);
    expect(promptA.deadline - promptA.serverNow).toBeGreaterThan(windowMs - 500);
    expect(promptA.deadline - promptA.serverNow).toBeLessThanOrEqual(windowMs);

    const extended = waitForEvent(socketB, "session:extended");
    expect(await emit(socketA, "session:extend-response", { sessionId, accept: true })).toEqual({
      ok: true,
    });
    expect(await emit(socketB, "session:extend-response", { sessionId, accept: true })).toEqual({
      ok: true,
    });
    expect(await extended).toEqual({ sessionId });

    const row = await db("tandem_sessions").where({ id: sessionId }).first();
    expect(row.extended).toBe(true);
    expect(row.ended_at).toBeNull();

    // Pasada la ventana, nada la termina: sin temporizador de fin.
    let ended = false;
    socketA.once("session:ended", () => {
      ended = true;
    });
    await new Promise((resolve) => setTimeout(resolve, windowMs + 1000));
    expect(ended).toBe(false);
    expect((await db("tandem_sessions").where({ id: sessionId }).first()).ended_at).toBeNull();

    await emit(socketA, "session:leave", { sessionId });
    expect(await endReason(sessionId)).toBe("left");
  });

  it("si uno rechaza termina con completed", async () => {
    const { socketA, socketB, sessionId } = await openSession();
    await waitForEvent(socketA, "session:extend-prompt", promptTimeout);
    const ended = waitForEvent(socketB, "session:ended");
    await emit(socketA, "session:extend-response", { sessionId, accept: true });
    await emit(socketB, "session:extend-response", { sessionId, accept: false });
    expect(await ended).toEqual({ sessionId, reason: "completed" });
    expect(await endReason(sessionId)).toBe("completed");
  });

  it("si nadie responde a tiempo termina con completed", async () => {
    const { socketA, sessionId } = await openSession();
    const prompt = await waitForEvent(socketA, "session:extend-prompt", promptTimeout);
    const ended = await waitForEvent(socketA, "session:ended", windowMs + 3000);
    expect(ended).toEqual({ sessionId, reason: "completed" });
    expect(Date.now()).toBeGreaterThanOrEqual(prompt.deadline - 500);
    const row = await db("tandem_sessions").where({ id: sessionId }).first();
    expect(row.extended).toBe(false);
  });

  it("con uno desconectado al llegar el fin no hay propuesta", async () => {
    const { socketA, socketB, sessionId } = await openSession();
    let prompted = false;
    socketA.on("session:extend-prompt", () => {
      prompted = true;
    });
    // B se va un instante antes del fin: queda en gracia de reconexión, no conectado.
    // Con 2 s de gracia, la gracia vence 1 s después del fin: el fin la encuentra desconectada.
    await new Promise((resolve) => setTimeout(resolve, sessionMs - 1000));
    socketB.close();
    const ended = await waitForEvent(socketA, "session:ended", promptTimeout);
    expect(prompted).toBe(false);
    expect(ended.reason).toBe("completed");
    expect(await endReason(sessionId)).toBe("completed");
  });

  it("responder sin propuesta abierta devuelve SESSION_ENDED", async () => {
    const { socketA, sessionId } = await openSession();
    expect(await emit(socketA, "session:extend-response", { sessionId, accept: true })).toEqual({
      ok: false,
      error: { code: "SESSION_ENDED" },
    });
    await emit(socketA, "session:leave", { sessionId });
  });
});
