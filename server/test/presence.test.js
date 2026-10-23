import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPresence } from "../realtime/presence.js";
import {
  CLIENT_HEADER,
  connectSocket,
  createMatch,
  createUser,
  loginAgent,
  loginCookie,
  resetUserData,
  startRealtimeServer,
  waitForEvent,
} from "./helpers.js";

describe("createPresence", () => {
  it("offline sólo al cerrar el último socket", () => {
    const presence = createPresence();
    expect(presence.statusOf(1)).toBe("offline");
    presence.connect(1, "a");
    presence.connect(1, "b");
    expect(presence.statusOf(1)).toBe("available");
    expect(presence.disconnect(1, "a")).toBe(false);
    expect(presence.statusOf(1)).toBe("available");
    expect(presence.disconnect(1, "b")).toBe(true);
    expect(presence.statusOf(1)).toBe("offline");
  });

  it("No disponible o en sesión es busy", () => {
    const presence = createPresence();
    presence.connect(2, "a");
    presence.setManualBusy(2, true);
    expect(presence.statusOf(2)).toBe("busy");
    presence.setManualBusy(2, false);
    presence.setInSession(2, true);
    expect(presence.statusOf(2)).toBe("busy");
    presence.setInSession(2, false);
    expect(presence.statusOf(2)).toBe("available");
  });

  it("una cuenta hidden, suspended o deleted se ve offline aunque esté conectada", () => {
    const presence = createPresence();
    for (const status of ["hidden", "suspended", "deleted"]) {
      presence.connect(3, "a", status);
      expect(presence.statusOf(3), status).toBe("offline");
    }
    presence.setAccountStatus(3, "active");
    expect(presence.statusOf(3)).toBe("available");
  });

  it("cada servidor tiene su propia presencia", () => {
    const first = createPresence();
    const second = createPresence();
    first.connect(4, "a");
    expect(second.statusOf(4)).toBe("offline");
  });
});

describe("Socket.IO con sesión y presencia", () => {
  let server;
  const sockets = [];

  async function open(user) {
    const socket = await connectSocket(server.url, await loginCookie(server.app, user));
    sockets.push(socket);
    return socket;
  }

  // Cola de los presence:update de un usuario: guarda los que llegan antes de pedirlos (el
  // servidor puede avisar antes del ack o del evento connect del cliente) y los entrega en orden.
  function updatesFor(socket, userId) {
    const received = [];
    const queue = [];
    const waiting = [];
    socket.on("presence:update", (payload) => {
      if (payload.userId !== userId) {
        return;
      }
      received.push(payload.status);
      const resolve = waiting.shift();
      if (resolve) {
        resolve(payload.status);
      } else {
        queue.push(payload.status);
      }
    });
    return {
      received,
      next: () =>
        queue.length > 0
          ? Promise.resolve(queue.shift())
          : new Promise((resolve) => waiting.push(resolve)),
    };
  }

  const emitWithAck = (socket, event, payload) =>
    new Promise((resolve) => socket.emit(event, payload, resolve));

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

  it("rechaza un socket sin sesión con UNAUTHENTICATED", async () => {
    await expect(connectSocket(server.url, null)).rejects.toThrow("UNAUTHENTICATED");
  });

  it("rechaza un usuario sin verificar", async () => {
    const user = await createUser({ verified: false, onboarded: false, placed: false });
    const cookie = await loginCookie(server.app, user);
    await expect(connectSocket(server.url, cookie)).rejects.toThrow("UNAUTHENTICATED");
  });

  it("informa available, busy y offline a los amigos, con varias pestañas", async () => {
    const a = await createUser();
    const b = await createUser({ native: "en", learning: "es" });
    await createMatch(a, b);

    const socketA = await open(a);
    const updates = updatesFor(socketA, b.id);

    const firstTab = await open(b);
    expect(await updates.next()).toBe("available");
    const secondTab = await open(b);
    // La segunda pestaña no cambia el estado: el próximo aviso es el de busy.
    await emitWithAck(secondTab, "presence:set-busy", { busy: true });
    expect(await updates.next()).toBe("busy");

    // Cerrar una de las dos pestañas no avisa nada: el próximo aviso es el de volver a available.
    firstTab.close();
    await emitWithAck(secondTab, "presence:set-busy", { busy: false });
    expect(await updates.next()).toBe("available");

    secondTab.close();
    expect(await updates.next()).toBe("offline");
    expect(updates.received).toEqual(["available", "busy", "available", "offline"]);
  });

  it("el snapshot trae el estado de cada amigo al conectarse", async () => {
    const a = await createUser();
    const online = await createUser({ native: "en", learning: "es" });
    const away = await createUser({ native: "en", learning: "es" });
    await createMatch(a, online);
    await createMatch(a, away);
    await open(online);

    const cookie = await loginCookie(server.app, a);
    const socket = await import("socket.io-client").then(({ io }) =>
      io(server.url, { extraHeaders: { cookie }, reconnection: false, forceNew: true }),
    );
    sockets.push(socket);
    const snapshot = await waitForEvent(socket, "presence:snapshot");
    expect(snapshot.statuses).toEqual({ [online.id]: "available", [away.id]: "offline" });
  });

  it("presence:set-busy con payload inválido responde VALIDATION_ERROR", async () => {
    const socket = await open(await createUser());
    const ack = await new Promise((resolve) =>
      socket.emit("presence:set-busy", { busy: "sí" }, resolve),
    );
    expect(ack).toEqual({ ok: false, error: { code: "VALIDATION_ERROR" } });
  });

  it("un like mutuo emite match:new a los sockets de ambos", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const socketA = await open(a);
    const socketB = await open(b);
    const agentA = await loginAgent(server.app, a);
    const agentB = await loginAgent(server.app, b);

    await agentA.post(`/api/discover/${b.id}/like`).set(CLIENT_HEADER);
    const [toA, toB, res] = await Promise.all([
      waitForEvent(socketA, "match:new"),
      waitForEvent(socketB, "match:new"),
      agentB.post(`/api/discover/${a.id}/like`).set(CLIENT_HEADER),
    ]);
    expect(res.body.data.matched).toBe(true);
    expect(toA).toMatchObject({ matchId: res.body.data.matchId, user: { id: b.id } });
    expect(toB).toMatchObject({ matchId: res.body.data.matchId, user: { id: a.id } });
    expect(toA.user).not.toHaveProperty("email");
  });
});
