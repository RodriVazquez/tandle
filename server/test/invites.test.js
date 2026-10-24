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

describe("invitaciones y creación de sesión", () => {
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

  // Conecta y espera el snapshot: recién ahí el servidor registró la presencia del usuario.
  // La escucha va antes de conectar (CONNECT y snapshot pueden llegar juntos por long-polling).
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

  // Registra todo lo que le llega a un socket para comprobar que no recibió algo.
  function record(socket, event) {
    const received = [];
    socket.on(event, (payload) => received.push(payload));
    return received;
  }

  async function friends() {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    await createMatch(a, b);
    return { a, b, socketA: await connect(a), socketB: await connect(b) };
  }

  it("una invitación válida llega con expiresAt = ahora + INVITE_TTL_SEC", async () => {
    const { b, socketA, socketB } = await friends();
    const received = waitForEvent(socketB, "invite:received");
    const before = Date.now();
    const ack = await emit(socketA, "invite:send", { toUserId: b.id });
    const invite = await received;

    expect(ack.ok).toBe(true);
    expect(invite.inviteId).toBe(ack.inviteId);
    expect(invite.expiresAt).toBe(ack.expiresAt);
    const ttlMs = config.timings.inviteTtlSec * 1000;
    expect(invite.expiresAt).toBeGreaterThanOrEqual(before + ttlMs);
    expect(invite.expiresAt).toBeLessThanOrEqual(Date.now() + ttlMs);
    expect(typeof invite.serverNow).toBe("number");
    expect(invite.from).not.toHaveProperty("email");
  });

  it("si el invitado está ocupado responde NOT_AVAILABLE y no le llega nada", async () => {
    const { b, socketA, socketB } = await friends();
    const received = record(socketB, "invite:received");
    await emit(socketB, "presence:set-busy", { busy: true });

    const ack = await emit(socketA, "invite:send", { toUserId: b.id });
    expect(ack).toEqual({ ok: false, error: { code: "NOT_AVAILABLE" } });
    // Ida y vuelta con B: si el servidor le hubiera emitido algo, ya habría llegado.
    await emit(socketB, "presence:set-busy", { busy: false });
    expect(received).toHaveLength(0);
  });

  it("no se puede invitar a alguien que no es amigo ni a uno mismo", async () => {
    const { a, socketA } = await friends();
    const stranger = await createUser({ native: "en", learning: "es" });
    await connect(stranger);
    expect(await emit(socketA, "invite:send", { toUserId: stranger.id })).toEqual({
      ok: false,
      error: { code: "NOT_FRIENDS" },
    });
    expect(await emit(socketA, "invite:send", { toUserId: a.id })).toEqual({
      ok: false,
      error: { code: "VALIDATION_ERROR" },
    });
  });

  it("una segunda invitación del mismo par responde INVITE_PENDING", async () => {
    const { a, b, socketA, socketB } = await friends();
    expect((await emit(socketA, "invite:send", { toUserId: b.id })).ok).toBe(true);
    expect(await emit(socketB, "invite:send", { toUserId: a.id })).toEqual({
      ok: false,
      error: { code: "INVITE_PENDING" },
    });
  });

  it("el rechazo avisa invite:declined a quien invitó", async () => {
    const { b, socketA, socketB } = await friends();
    const { inviteId } = await emit(socketA, "invite:send", { toUserId: b.id });
    const declined = waitForEvent(socketA, "invite:declined");
    expect(await emit(socketB, "invite:respond", { inviteId, accept: false })).toEqual({
      ok: true,
    });
    expect(await declined).toEqual({ inviteId });
  });

  it("sin respuesta vence para ambos y aceptar después responde INVITE_EXPIRED", async () => {
    const { b, socketA, socketB } = await friends();
    const { inviteId } = await emit(socketA, "invite:send", { toUserId: b.id });
    const [toA, toB] = await Promise.all([
      waitForEvent(socketA, "invite:expired"),
      waitForEvent(socketB, "invite:expired"),
    ]);
    expect(toA).toEqual({ inviteId });
    expect(toB).toEqual({ inviteId });
    expect(await emit(socketB, "invite:respond", { inviteId, accept: true })).toEqual({
      ok: false,
      error: { code: "INVITE_EXPIRED" },
    });
  });

  it("aceptar crea la sesión, avisa a los dos y los pone ocupados", async () => {
    const { a, b, socketA, socketB } = await friends();
    const { inviteId } = await emit(socketA, "invite:send", { toUserId: b.id });
    const startedA = waitForEvent(socketA, "session:started");
    const startedB = waitForEvent(socketB, "session:started");
    const ack = await emit(socketB, "invite:respond", { inviteId, accept: true });
    const [toA, toB] = await Promise.all([startedA, startedB]);

    expect(ack.ok).toBe(true);
    expect(toA.sessionId).toBe(ack.sessionId);
    expect(toB.sessionId).toBe(ack.sessionId);
    const rows = await db("tandem_sessions").where({ inviter_id: a.id, invitee_id: b.id });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ first_language: "es", second_language: "en", ended_at: null });
    const durationMs = rows[0].scheduled_end_at - rows[0].started_at;
    expect(durationMs).toBe(config.timings.sessionDurationSec * 1000);

    const { presence } = server.app.locals.realtime;
    expect(presence.statusOf(a.id)).toBe("busy");
    expect(presence.statusOf(b.id)).toBe("busy");

    // Invitar a alguien que está en sesión: NOT_AVAILABLE.
    const c = await createUser({ native: "en", learning: "es" });
    await createMatch(a, c);
    const socketC = await connect(c);
    expect(await emit(socketC, "invite:send", { toUserId: a.id })).toEqual({
      ok: false,
      error: { code: "NOT_AVAILABLE" },
    });
  });
});
