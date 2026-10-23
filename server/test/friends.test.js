import { io as ioClient } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { db } from "../db.js";
import {
  createMatch,
  createUser,
  loginAgent,
  loginCookie,
  resetUserData,
  startRealtimeServer,
  waitForEvent,
} from "./helpers.js";

async function friendsOf(app, user) {
  const agent = await loginAgent(app, user);
  const res = await agent.get("/api/friends");
  expect(res.status).toBe(200);
  return res.body.data;
}

describe("API de amigos", () => {
  let app;

  beforeAll(async () => {
    await resetUserData();
    app = createApp();
  });

  it("devuelve sólo los matches vigentes, con perfil público y offline", async () => {
    const a = await createUser();
    const zoe = await createUser({ native: "en", learning: "es", displayName: "Zoe" });
    const ben = await createUser({ native: "en", learning: "es", displayName: "ben" });
    const stranger = await createUser({ native: "en", learning: "es" });
    const zoeMatch = await createMatch(a, zoe);
    await createMatch(a, ben);

    const friends = await friendsOf(app, a);
    expect(friends.map((f) => f.userId)).toEqual([ben.id, zoe.id]);
    expect(friends.map((f) => f.userId)).not.toContain(stranger.id);
    const entry = friends.find((f) => f.userId === zoe.id);
    expect(entry).toMatchObject({
      matchId: zoeMatch,
      displayName: "Zoe",
      nativeLanguage: "en",
      learningLanguage: "es",
      hasPhoto: false,
      status: "offline",
    });
    expect(entry.age).toBeGreaterThanOrEqual(18);
    expect(entry).not.toHaveProperty("email");
  });

  it("excluye amigos borrados, matches deshechos y bloqueos en cualquier sentido", async () => {
    const a = await createUser();
    const deleted = await createUser({ native: "en", learning: "es", status: "deleted" });
    const unmatched = await createUser({ native: "en", learning: "es" });
    const blockedByA = await createUser({ native: "en", learning: "es" });
    const blockedA = await createUser({ native: "en", learning: "es" });
    const kept = await createUser({ native: "en", learning: "es" });
    for (const other of [deleted, unmatched, blockedByA, blockedA, kept]) {
      await createMatch(a, other);
    }
    await db("matches")
      .where({ user_a_id: Math.min(a.id, unmatched.id), user_b_id: Math.max(a.id, unmatched.id) })
      .update({ unmatched_at: db.fn.now() });
    await db("blocks").insert([
      { blocker_id: a.id, blocked_id: blockedByA.id },
      { blocker_id: blockedA.id, blocked_id: a.id },
    ]);

    const ids = (await friendsOf(app, a)).map((f) => f.userId);
    expect(ids).toEqual([kept.id]);
  });

  it("sin onboarding responde 403 ONBOARDING_REQUIRED", async () => {
    const user = await createUser({ onboarded: false, placed: false });
    const agent = await loginAgent(app, user);
    const res = await agent.get("/api/friends");
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("ONBOARDING_REQUIRED");
  });
});

describe("API de amigos con servidor realtime", () => {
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

  // El CONNECT y el presence:snapshot pueden llegar en la misma respuesta de long-polling: la
  // escucha del snapshot se registra antes de conectar para no perderlo.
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

  it("informa available a un amigo con un socket conectado", async () => {
    const a = await createUser();
    const b = await createUser({ native: "en", learning: "es" });
    const away = await createUser({ native: "en", learning: "es" });
    await createMatch(a, b);
    await createMatch(a, away);
    await connect(b);

    const friends = await friendsOf(server.app, a);
    expect(friends.find((f) => f.userId === b.id).status).toBe("available");
    expect(friends.find((f) => f.userId === away.id).status).toBe("offline");
  });

  it("una cuenta hidden se ve offline aunque esté conectada", async () => {
    const a = await createUser();
    const hidden = await createUser({ native: "en", learning: "es", status: "hidden" });
    await createMatch(a, hidden);
    await connect(hidden);

    const friends = await friendsOf(server.app, a);
    expect(friends.find((f) => f.userId === hidden.id).status).toBe("offline");
  });
});
