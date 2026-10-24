import { io as ioClient } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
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

describe("bloqueos y cuentas ocultas en tiempo real", () => {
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

  // Conecta y espera el snapshot (la escucha va antes de conectar: pueden llegar juntos).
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

  async function connectedFriends() {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    await createMatch(a, b);
    return { a, b, socketA: await connect(a), socketB: await connect(b) };
  }

  it("al bloquear, los dos reciben friend:removed y ya no pueden invitarse", async () => {
    const { a, b, socketA, socketB } = await connectedFriends();
    const removedA = waitForEvent(socketA, "friend:removed");
    const removedB = waitForEvent(socketB, "friend:removed");

    const res = await (await loginAgent(server.app, a))
      .post(`/api/blocks/${b.id}`)
      .set(CLIENT_HEADER);
    expect(res.status).toBe(204);
    expect(await removedA).toEqual({ userId: b.id });
    expect(await removedB).toEqual({ userId: a.id });

    expect(await emit(socketA, "invite:send", { toUserId: b.id })).toEqual({
      ok: false,
      error: { code: "NOT_FRIENDS" },
    });
    expect(await emit(socketB, "invite:send", { toUserId: a.id })).toEqual({
      ok: false,
      error: { code: "NOT_FRIENDS" },
    });
  });

  it("un bloqueo con invitación pendiente la cancela para los dos", async () => {
    const { a: c, b: d, socketA: socketC, socketB: socketD } = await connectedFriends();
    const sent = await emit(socketC, "invite:send", { toUserId: d.id });
    expect(sent.ok).toBe(true);

    const expiredC = waitForEvent(socketC, "invite:expired");
    const expiredD = waitForEvent(socketD, "invite:expired");
    await (await loginAgent(server.app, c)).post(`/api/blocks/${d.id}`).set(CLIENT_HEADER);
    expect(await expiredC).toEqual({ inviteId: sent.inviteId });
    expect(await expiredD).toEqual({ inviteId: sent.inviteId });

    // La invitación ya no existe: aceptarla no crea una sesión.
    expect(
      await emit(socketD, "invite:respond", { inviteId: sent.inviteId, accept: true }),
    ).toEqual({ ok: false, error: { code: "INVITE_EXPIRED" } });
  });

  it("una cuenta reportada se ve offline para sus amigos y no se la puede invitar", async () => {
    // E y F son amigos; F está conectado.
    const { a: e, socketB: socketF } = await connectedFriends();
    const reporter = await createUser();

    const offline = new Promise((resolve) => {
      socketF.on("presence:update", (payload) => {
        if (payload.userId === e.id && payload.status === "offline") {
          resolve(payload);
        }
      });
    });
    const res = await (await loginAgent(server.app, reporter))
      .post("/api/reports")
      .set(CLIENT_HEADER)
      .send({ reportedId: e.id, reason: "spam" });
    expect(res.status).toBe(201);
    expect(await offline).toEqual({ userId: e.id, status: "offline" });

    expect(await emit(socketF, "invite:send", { toUserId: e.id })).toEqual({
      ok: false,
      error: { code: "NOT_AVAILABLE" },
    });
  });
});
