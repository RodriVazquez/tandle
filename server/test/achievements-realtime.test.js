import { setTimeout as delay } from "node:timers/promises";
import { io as ioClient } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EVENTS, events } from "../lib/events.js";
import {
  createUser,
  loginCookie,
  resetUserData,
  startRealtimeServer,
  waitForEvent,
} from "./helpers.js";

describe("aviso de logros por Socket.IO", () => {
  let server;
  let listenersBefore;
  const sockets = [];

  beforeAll(async () => {
    await resetUserData();
    listenersBefore = events.listenerCount(EVENTS.ACHIEVEMENT_UNLOCKED);
    server = await startRealtimeServer();
  });

  afterAll(async () => {
    for (const socket of sockets) {
      socket.close();
    }
    if (server) {
      await server.close();
    }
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

  it("llega a todos los sockets del dueño y a nadie más", async () => {
    const a = await createUser();
    const b = await createUser({ native: "en", learning: "es" });
    const [a1, a2, b1] = [await connect(a), await connect(a), await connect(b)];
    const receivedByB = [];
    b1.on("achievement:unlocked", (payload) => receivedByB.push(payload));

    const onA1 = waitForEvent(a1, "achievement:unlocked");
    const onA2 = waitForEvent(a2, "achievement:unlocked");
    events.emit(EVENTS.ACHIEVEMENT_UNLOCKED, { userId: a.id, key: "first_match" });

    expect(await onA1).toEqual({ key: "first_match" });
    expect(await onA2).toEqual({ key: "first_match" });
    await delay(1000);
    expect(receivedByB).toEqual([]);
  });

  it("al cerrar, el bus queda con los listeners que tenía antes de arrancar", async () => {
    expect(events.listenerCount(EVENTS.ACHIEVEMENT_UNLOCKED)).toBe(listenersBefore + 1);
    for (const socket of sockets.splice(0)) {
      socket.close();
    }
    await server.close();
    server = null;
    expect(events.listenerCount(EVENTS.ACHIEVEMENT_UNLOCKED)).toBe(listenersBefore);
  });
});
