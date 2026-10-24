import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Excepción documentada: vitest.config.js está congelado y este es el único tiempo de test que no
// está ahí. Tiene que fijarse antes de importar server/calls/config.js.
vi.hoisted(() => {
  process.env.VIDEO_INVITE_TTL_SEC = "2";
});

import { io as ioClient } from "socket.io-client";
import { db } from "../db.js";
import { createCallEngine } from "../realtime/calls.js";
import {
  createMatch,
  createUser,
  loginCookie,
  resetUserData,
  startRealtimeServer,
  waitForEvent,
} from "./helpers.js";

describe("videollamada: propuesta y señalización", () => {
  let server;
  let sockets;

  beforeEach(async () => {
    await resetUserData();
    server = await startRealtimeServer();
    await server.app.locals.realtime.sessions.calls.ready;
    sockets = [];
  });

  afterEach(async () => {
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

  // Todo lo que le llega a un socket de ciertos eventos, para comprobar que algo NO llegó.
  function record(socket, eventNames) {
    const received = [];
    for (const name of eventNames) {
      socket.on(name, (payload) => received.push({ name, payload }));
    }
    return received;
  }

  // Ida y vuelta con un socket: lo que el servidor le haya emitido antes ya llegó.
  const roundTrip = (socket) => emit(socket, "presence:set-busy", { busy: false });

  // A (invita) y B en una sesión abierta del motor, más C, un tercero conectado.
  async function openSession() {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const c = await createUser();
    const matchId = await createMatch(a, b);
    const socketA = await connect(a);
    const socketB = await connect(b);
    const socketC = await connect(c);
    const { sessions } = server.app.locals.realtime;
    const row = await sessions.startSession({ matchId, inviterId: a.id, inviteeId: b.id });
    return { a, b, socketA, socketB, socketC, sessionId: row.id };
  }

  const callRow = (callId) => db("video_calls").where({ id: callId }).first();

  it("la propuesta llega sólo al otro; terceros y duplicados se rechazan", async () => {
    const { a, socketA, socketB, socketC, sessionId } = await openSession();
    const toA = record(socketA, ["call:proposed"]);
    const toC = record(socketC, ["call:proposed", "call:offer"]);
    const proposedToB = waitForEvent(socketB, "call:proposed");

    const ack = await emit(socketA, "call:propose", { sessionId });
    expect(ack.ok).toBe(true);
    const proposed = await proposedToB;
    expect(proposed).toMatchObject({ callId: ack.callId, sessionId, expiresAt: ack.expiresAt });
    expect(proposed.from.id).toBe(a.id);
    expect(typeof proposed.serverNow).toBe("number");
    expect((await callRow(ack.callId)).status).toBe("pending");

    expect(await emit(socketC, "call:propose", { sessionId })).toEqual({
      ok: false,
      error: { code: "NOT_PARTICIPANT" },
    });
    expect(await emit(socketC, "call:offer", { callId: ack.callId, sdp: "v=0" })).toEqual({
      ok: false,
      error: { code: "NOT_PARTICIPANT" },
    });
    expect(await emit(socketB, "call:propose", { sessionId })).toEqual({
      ok: false,
      error: { code: "CALL_BUSY" },
    });

    await Promise.all([roundTrip(socketA), roundTrip(socketB), roundTrip(socketC)]);
    expect(toA).toHaveLength(0);
    expect(toC).toHaveLength(0);
  });

  it("sin respuesta vence para los dos, y otra propuesta antes de 10 s se limita", async () => {
    const { socketA, socketB, sessionId } = await openSession();
    const { callId } = await emit(socketA, "call:propose", { sessionId });
    const [toA, toB] = await Promise.all([
      waitForEvent(socketA, "call:expired"),
      waitForEvent(socketB, "call:expired"),
    ]);
    expect(toA).toEqual({ callId });
    expect(toB).toEqual({ callId });
    expect((await callRow(callId)).status).toBe("expired");
    expect(await emit(socketB, "call:propose", { sessionId })).toEqual({
      ok: false,
      error: { code: "CALL_RATE_LIMITED" },
    });
  });

  it("aceptar, ready, señalización sólo al otro y colgar", async () => {
    const { socketA, socketB, socketC, sessionId } = await openSession();
    const { callId } = await emit(socketA, "call:propose", { sessionId });

    const acceptedA = waitForEvent(socketA, "call:accepted");
    const acceptedB = waitForEvent(socketB, "call:accepted");
    expect(await emit(socketB, "call:respond", { callId, accept: true })).toEqual({ ok: true });
    expect(await acceptedA).toEqual({ callId });
    expect(await acceptedB).toEqual({ callId });
    const active = await callRow(callId);
    expect(active.status).toBe("active");
    expect(active.started_at).not.toBeNull();

    // call:ready del invitado llega sólo a quien propuso.
    const echoB = record(socketB, ["call:ready", "call:offer", "call:ice"]);
    const echoA = record(socketA, ["call:ready", "call:answer"]);
    const readyToA = waitForEvent(socketA, "call:ready");
    expect(await emit(socketB, "call:ready", { callId })).toEqual({ ok: true });
    expect(await readyToA).toEqual({ callId });
    // De quien propuso o de un tercero, no llega a nadie.
    expect((await emit(socketA, "call:ready", { callId })).ok).toBe(false);
    expect(await emit(socketC, "call:ready", { callId })).toEqual({
      ok: false,
      error: { code: "NOT_PARTICIPANT" },
    });

    // offer e ice de A llegan a B; answer de B llega a A. Nada vuelve a quien lo mandó.
    const offerToB = waitForEvent(socketB, "call:offer");
    await emit(socketA, "call:offer", { callId, sdp: "v=0 oferta" });
    expect(await offerToB).toEqual({ callId, sdp: "v=0 oferta" });
    const iceToB = waitForEvent(socketB, "call:ice");
    const candidate = { candidate: "candidate:1 1 udp 1 1.2.3.4 5 typ host", sdpMid: "0" };
    await emit(socketA, "call:ice", { callId, candidate });
    expect((await iceToB).candidate).toEqual(candidate);
    const answerToA = waitForEvent(socketA, "call:answer");
    await emit(socketB, "call:answer", { callId, sdp: "v=0 respuesta" });
    expect((await answerToA).sdp).toBe("v=0 respuesta");

    await Promise.all([roundTrip(socketA), roundTrip(socketB)]);
    expect(echoB.map((event) => event.name)).toEqual(["call:offer", "call:ice"]);
    expect(echoA.map((event) => event.name)).toEqual(["call:ready", "call:answer"]);

    const endedA = waitForEvent(socketA, "call:ended");
    const endedB = waitForEvent(socketB, "call:ended");
    expect(await emit(socketA, "call:hangup", { callId })).toEqual({ ok: true });
    expect(await endedA).toEqual({ callId, reason: "hangup" });
    expect(await endedB).toEqual({ callId, reason: "hangup" });
    const ended = await callRow(callId);
    expect(ended).toMatchObject({ status: "ended", end_reason: "hangup" });
  });

  it("si la sesión termina con la llamada activa, la llamada termina con session_ended", async () => {
    const { socketA, socketB, sessionId } = await openSession();
    const { callId } = await emit(socketA, "call:propose", { sessionId });
    await emit(socketB, "call:respond", { callId, accept: true });

    const endedB = waitForEvent(socketB, "call:ended");
    await emit(socketA, "session:leave", { sessionId });
    expect(await endedB).toEqual({ callId, reason: "session_ended" });
    expect(await callRow(callId)).toMatchObject({ status: "ended", end_reason: "session_ended" });
  });

  it("el rechazo deja la fila rejected y avisa a quien propuso", async () => {
    const { socketA, socketB, sessionId } = await openSession();
    const { callId } = await emit(socketA, "call:propose", { sessionId });
    const rejected = waitForEvent(socketA, "call:rejected");
    await emit(socketB, "call:respond", { callId, accept: false });
    expect(await rejected).toEqual({ callId });
    expect((await callRow(callId)).status).toBe("rejected");
  });

  it("la cancelación deja la fila cancelled y avisa al otro", async () => {
    const { socketA, socketB, sessionId } = await openSession();
    const { callId } = await emit(socketA, "call:propose", { sessionId });
    const cancelled = waitForEvent(socketB, "call:cancelled");
    expect(await emit(socketA, "call:cancel", { callId })).toEqual({ ok: true });
    expect(await cancelled).toEqual({ callId });
    expect((await callRow(callId)).status).toBe("cancelled");
  });

  it("endBetween cierra una llamada abierta insertada por SQL y avisa a los dos", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const matchId = await createMatch(a, b);
    const socketA = await connect(a);
    const socketB = await connect(b);
    const now = new Date();
    const [session] = await db("tandem_sessions")
      .insert({
        match_id: matchId,
        inviter_id: a.id,
        invitee_id: b.id,
        first_language: "es",
        second_language: "en",
        started_at: now,
        phase_switch_at: now,
        scheduled_end_at: now,
      })
      .returning("*");
    const [call] = await db("video_calls")
      .insert({ session_id: session.id, proposer_id: a.id, status: "active", started_at: now })
      .returning("*");

    const { calls } = server.app.locals.realtime.sessions;
    const endedA = waitForEvent(socketA, "call:ended");
    const endedB = waitForEvent(socketB, "call:ended");
    await calls.endBetween(a.id, b.id, "reported");
    expect(await endedA).toEqual({ callId: call.id, reason: "reported" });
    expect(await endedB).toEqual({ callId: call.id, reason: "reported" });
    expect(await callRow(call.id)).toMatchObject({ status: "ended", end_reason: "reported" });

    // Sin llamada abierta no lanza.
    await expect(calls.endBetween(a.id, b.id, "reported")).resolves.toBeUndefined();
  });

  it("la migración 002 aceptó el motivo recorded_without_consent", async () => {
    const reporter = await createUser();
    const reported = await createUser();
    await expect(
      db("reports").insert({
        reporter_id: reporter.id,
        reported_id: reported.id,
        reason: "recorded_without_consent",
      }),
    ).resolves.toBeDefined();
    expect(await db.schema.hasTable("video_calls")).toBe(true);
  });

  // Último caso: cierra todas las llamadas abiertas de la base.
  it("al crearse, el motor cierra las llamadas que quedaron abiertas", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const matchId = await createMatch(a, b);
    const now = new Date();
    const sessionRow = {
      match_id: matchId,
      inviter_id: a.id,
      invitee_id: b.id,
      first_language: "es",
      second_language: "en",
      started_at: now,
      phase_switch_at: now,
      scheduled_end_at: now,
    };
    const [s1, s2] = await db("tandem_sessions").insert([sessionRow, sessionRow]).returning("id");
    const inserted = await db("video_calls")
      .insert([
        { session_id: s1.id, proposer_id: a.id, status: "pending" },
        { session_id: s2.id, proposer_id: a.id, status: "active", started_at: now },
      ])
      .returning("id");

    const engine = createCallEngine({ io: server.io, getOpenSession: () => null });
    await engine.ready;
    const rows = await db("video_calls").whereIn(
      "id",
      inserted.map((row) => row.id),
    );
    for (const row of rows) {
      expect(row.status).toBe("ended");
      expect(row.end_reason).toBe("session_ended");
      expect(row.ended_at).not.toBeNull();
    }
    engine.stopAll();
  });
});
