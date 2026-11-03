import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { io as ioClient } from "socket.io-client";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { config } from "../config.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import {
  createMatch,
  createUser,
  loginCookie,
  resetUserData,
  startRealtimeServer,
  waitForEvent,
} from "./helpers.js";

const realtimeDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../realtime");

describe("motor de sesión tándem", () => {
  let server;
  const sockets = [];
  const listeners = [];

  beforeAll(async () => {
    await resetUserData();
    server = await startRealtimeServer();
  });

  afterEach(() => {
    for (const listener of listeners.splice(0)) {
      events.off(EVENTS.SESSION_ENDED, listener);
    }
  });

  afterAll(async () => {
    for (const socket of sockets) {
      socket.close();
    }
    await server.close();
  });

  // Conecta con las escuchas ya registradas (CONNECT y los primeros eventos pueden llegar juntos)
  // y espera el snapshot: recién ahí el servidor terminó de registrar el socket.
  async function connect(user, early = []) {
    const cookie = await loginCookie(server.app, user);
    const socket = ioClient(server.url, {
      extraHeaders: { cookie },
      reconnection: false,
      forceNew: true,
    });
    sockets.push(socket);
    const pending = Object.fromEntries(early.map((event) => [event, waitForEvent(socket, event)]));
    await waitForEvent(socket, "presence:snapshot");
    return { socket, pending };
  }

  const emit = (socket, event, payload) =>
    new Promise((resolve) => socket.emit(event, payload, resolve));

  // A (es → en) y B (en → es), amigos y conectados, con una sesión abierta que invitó A.
  async function openSession() {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const matchId = await createMatch(a, b);
    const socketA = (await connect(a)).socket;
    const socketB = (await connect(b)).socket;
    const { sessions } = server.app.locals.realtime;
    const row = await sessions.startSession({ matchId, inviterId: a.id, inviteeId: b.id });
    return { a, b, socketA, socketB, sessionId: row.id };
  }

  it("al aceptar guarda los tiempos del servidor y el idioma que aprende el invitado", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    await createMatch(a, b);
    const { socket: socketA } = await connect(a);
    const { socket: socketB } = await connect(b);
    const { inviteId } = await emit(socketA, "invite:send", { toUserId: b.id });
    const ack = await emit(socketB, "invite:respond", { inviteId, accept: true });

    const row = await db("tandem_sessions").where({ id: ack.sessionId }).first();
    const startedAt = new Date(row.started_at).getTime();
    expect(new Date(row.phase_switch_at).getTime() - startedAt).toBe(
      (config.timings.sessionDurationSec / 2) * 1000,
    );
    expect(new Date(row.scheduled_end_at).getTime() - startedAt).toBe(
      config.timings.sessionDurationSec * 1000,
    );
    expect(row.first_language).toBe("es");
    expect(row.second_language).toBe("en");
    await emit(socketA, "session:leave", { sessionId: ack.sessionId });
  });

  it("los mensajes de hasta 1000 caracteres llegan a los dos y se guardan", async () => {
    const { socketA, socketB, sessionId } = await openSession();
    const joined = await emit(socketB, "session:join", { sessionId });
    expect(joined.ok).toBe(true);
    expect(joined.state.session).toMatchObject({ id: sessionId, phase: 1, firstLanguage: "es" });
    expect(typeof joined.state.serverNow).toBe("number");

    const body = "a".repeat(1000);
    const toA = waitForEvent(socketA, "session:message");
    const toB = waitForEvent(socketB, "session:message");
    const ack = await emit(socketA, "session:message", { sessionId, body });
    expect(ack.ok).toBe(true);
    expect((await toA).message.body).toBe(body);
    expect((await toB).message.id).toBe(ack.message.id);

    const tooLong = await emit(socketA, "session:message", { sessionId, body: "a".repeat(1001) });
    expect(tooLong).toEqual({ ok: false, error: { code: "VALIDATION_ERROR" } });
    const rows = await db("session_messages").where({ session_id: sessionId });
    expect(rows).toHaveLength(1);

    const stranger = await createUser();
    const { socket: socketC } = await connect(stranger);
    expect(await emit(socketC, "session:join", { sessionId })).toEqual({
      ok: false,
      error: { code: "NOT_PARTICIPANT" },
    });
    await emit(socketA, "session:leave", { sessionId });
  });

  it("escribiendo / grabando llega sólo al compañero y no lo manda alguien de afuera", async () => {
    const { a, socketA, socketB, sessionId } = await openSession();
    let echoed = false;
    socketA.on("session:activity", () => {
      echoed = true;
    });
    const toB = waitForEvent(socketB, "session:activity");
    expect(await emit(socketA, "session:activity", { sessionId, activity: "typing" })).toEqual({
      ok: true,
    });
    expect(await toB).toEqual({ sessionId, userId: a.id, activity: "typing" });
    const recording = waitForEvent(socketB, "session:activity");
    await emit(socketA, "session:activity", { sessionId, activity: "recording" });
    expect((await recording).activity).toBe("recording");
    expect(echoed).toBe(false);

    expect(await emit(socketA, "session:activity", { sessionId, activity: "dancing" })).toEqual({
      ok: false,
      error: { code: "VALIDATION_ERROR" },
    });
    const stranger = await createUser();
    const { socket: socketC } = await connect(stranger);
    expect(await emit(socketC, "session:activity", { sessionId, activity: "typing" })).toEqual({
      ok: false,
      error: { code: "NOT_PARTICIPANT" },
    });
    await emit(socketA, "session:leave", { sessionId });
    expect(await emit(socketA, "session:activity", { sessionId, activity: "typing" })).toEqual({
      ok: false,
      error: { code: "SESSION_ENDED" },
    });
  });

  it("al llegar a la mitad emite session:phase con el segundo idioma a los dos", async () => {
    const { a, socketA, socketB, sessionId } = await openSession();
    const [toA, toB] = await Promise.all([
      waitForEvent(socketA, "session:phase"),
      waitForEvent(socketB, "session:phase"),
    ]);
    // Segundo idioma = el que aprende quien invitó (en); ayuda su nativo, que no es A.
    expect(toA).toMatchObject({ phase: 2, language: "en" });
    expect(toB.helperId).toBe(toA.helperId);
    expect(toA.helperId).not.toBe(a.id);
    expect(typeof toA.serverNow).toBe("number");
    await emit(socketA, "session:leave", { sessionId });
  });

  it("si se cae y vuelve dentro de la gracia recibe session:state con los mensajes", async () => {
    const { b, socketA, socketB, sessionId } = await openSession();
    await emit(socketA, "session:message", { sessionId, body: "Hola, ¿cómo estás?" });

    const disconnected = waitForEvent(socketA, "session:partner-disconnected");
    const before = Date.now();
    socketB.close();
    const notice = await disconnected;
    expect(notice.userId).toBe(b.id);
    expect(notice.graceEndsAt).toBeGreaterThanOrEqual(
      before + config.timings.reconnectGraceSec * 1000,
    );

    const reconnected = waitForEvent(socketA, "session:partner-reconnected");
    const { pending } = await connect(b, ["session:state"]);
    const state = await pending["session:state"];
    expect(state.session.id).toBe(sessionId);
    expect(state.messages.map((m) => m.body)).toEqual(["Hola, ¿cómo estás?"]);
    expect(await reconnected).toEqual({ userId: b.id });
    const row = await db("tandem_sessions").where({ id: sessionId }).first();
    expect(row.ended_at).toBeNull();
    await emit(socketA, "session:leave", { sessionId });
  });

  it("si no vuelve dentro de la gracia termina con partner_disconnected", async () => {
    const { socketA, socketB, sessionId } = await openSession();
    const ended = waitForEvent(socketA, "session:ended");
    socketB.close();
    expect(await ended).toEqual({ sessionId, reason: "partner_disconnected" });
    const row = await db("tandem_sessions").where({ id: sessionId }).first();
    expect(row.end_reason).toBe("partner_disconnected");
  });

  it("session:leave termina con left, una sola vez, y los dos vuelven a available", async () => {
    const { a, b, socketA, socketB, sessionId } = await openSession();
    const received = [];
    const listener = (payload) => received.push(payload);
    listeners.push(listener);
    events.on(EVENTS.SESSION_ENDED, listener);

    const endedB = waitForEvent(socketB, "session:ended");
    expect(await emit(socketA, "session:leave", { sessionId })).toEqual({ ok: true });
    expect(await endedB).toEqual({ sessionId, reason: "left" });
    // Una segunda salida no vuelve a cerrar.
    expect(await emit(socketB, "session:leave", { sessionId })).toEqual({
      ok: false,
      error: { code: "SESSION_ENDED" },
    });

    const row = await db("tandem_sessions").where({ id: sessionId }).first();
    expect(row.end_reason).toBe("left");
    expect(row.ended_at).not.toBeNull();
    const { presence } = server.app.locals.realtime;
    expect(presence.statusOf(a.id)).toBe("available");
    expect(presence.statusOf(b.id)).toBe("available");
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({ sessionId, endReason: "left", extended: false });
    expect(received[0].userIds.sort()).toEqual([a.id, b.id].sort());
  });

  it("sin hacer nada termina con completed a tiempo", async () => {
    const { socketA, sessionId } = await openSession();
    const limitMs =
      (config.timings.sessionDurationSec + config.timings.extensionWindowSec + 2) * 1000;
    const ended = await waitForEvent(socketA, "session:ended", limitMs);
    expect(ended).toEqual({ sessionId, reason: "completed" });
    const row = await db("tandem_sessions").where({ id: sessionId }).first();
    expect(new Date(row.ended_at) - new Date(row.started_at)).toBeLessThanOrEqual(limitMs);
  });

  it("ningún archivo de server/realtime usa un número literal como demora de un timer", () => {
    const literalDelay = /set(Timeout|Interval)\(\s*[^,]+,\s*\d/;
    for (const file of readdirSync(realtimeDir).filter((name) => name.endsWith(".js"))) {
      const source = readFileSync(path.join(realtimeDir, file), "utf8");
      expect(literalDelay.test(source), file).toBe(false);
    }
  });
});
