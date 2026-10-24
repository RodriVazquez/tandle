import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { db } from "../db.js";
import { friendshipBetween } from "../safety/visibility.js";
import {
  CLIENT_HEADER,
  createMatch,
  createUser,
  loginAgent,
  resetUserData,
  startRealtimeServer,
} from "./helpers.js";

async function idsOf(agent, path) {
  const res = await agent.get(path);
  expect(res.status, path).toBe(200);
  return res.body.data.map((item) => item.userId ?? item.id);
}

async function matchRow(a, b) {
  return db("matches")
    .where({ user_a_id: Math.min(a.id, b.id), user_b_id: Math.max(a.id, b.id) })
    .first();
}

describe("bloqueo, unmatch y reporte", () => {
  let app;

  beforeAll(async () => {
    await resetUserData();
    app = createApp();
  });

  // A (es → en) y B (en → es), compatibles y amigos.
  async function friends() {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    await createMatch(a, b);
    return { a, b, agentA: await loginAgent(app, a), agentB: await loginAgent(app, b) };
  }

  it("bloquear crea la fila, deshace el match y los oculta en amigos y en el feed", async () => {
    const { a, b, agentA, agentB } = await friends();
    expect(await friendshipBetween(a.id, b.id)).not.toBeNull();

    const res = await agentA.post(`/api/blocks/${b.id}`).set(CLIENT_HEADER);
    expect(res.status).toBe(204);
    expect(await db("blocks").where({ blocker_id: a.id, blocked_id: b.id })).toHaveLength(1);
    expect((await matchRow(a, b)).unmatched_at).not.toBeNull();
    expect(await friendshipBetween(a.id, b.id)).toBeNull();

    expect(await idsOf(agentA, "/api/friends")).not.toContain(b.id);
    expect(await idsOf(agentB, "/api/friends")).not.toContain(a.id);
    // Sin match, igual siguen siendo compatibles: el bloqueo es lo que los saca del feed.
    expect(await idsOf(agentA, "/api/discover")).not.toContain(b.id);
    expect(await idsOf(agentB, "/api/discover")).not.toContain(a.id);

    // Bloquear dos veces no duplica.
    expect((await agentA.post(`/api/blocks/${b.id}`).set(CLIENT_HEADER)).status).toBe(204);
    expect(await db("blocks").where({ blocker_id: a.id, blocked_id: b.id })).toHaveLength(1);
  });

  it("unmatch los saca de amigos sin bloquear", async () => {
    const { a, b, agentA, agentB } = await friends();
    const res = await agentA.delete(`/api/friends/${b.id}`).set(CLIENT_HEADER);
    expect(res.status).toBe(204);
    expect((await matchRow(a, b)).unmatched_at).not.toBeNull();
    expect(await db("blocks").where({ blocker_id: a.id })).toHaveLength(0);
    expect(await idsOf(agentA, "/api/friends")).not.toContain(b.id);
    expect(await idsOf(agentB, "/api/friends")).not.toContain(a.id);

    // Ya no son amigos: un segundo unmatch no encuentra nada.
    expect((await agentA.delete(`/api/friends/${b.id}`).set(CLIENT_HEADER)).status).toBe(404);
  });

  it("el primer reporte deja el reporte open y oculta al reportado", async () => {
    const { b, agentA } = await friends();
    const res = await agentA
      .post("/api/reports")
      .set(CLIENT_HEADER)
      .send({ reportedId: b.id, reason: "harassment", details: "Me insultó en la sesión." });
    expect(res.status).toBe(201);
    const report = await db("reports").where({ id: res.body.data.reportId }).first();
    expect(report).toMatchObject({ reported_id: b.id, reason: "harassment", status: "open" });
    expect((await db("users").where({ id: b.id }).first()).status).toBe("hidden");
  });

  it("una cuenta hidden sale del feed y se ve offline para sus amigos", async () => {
    const { b, agentA } = await friends();
    const friendOfB = await createUser({ native: "es", learning: "en" });
    await createMatch(friendOfB, b);
    const stranger = await createUser({ native: "es", learning: "en" });
    const agentStranger = await loginAgent(app, stranger);
    expect(await idsOf(agentStranger, "/api/discover")).toContain(b.id);

    await agentA.post("/api/reports").set(CLIENT_HEADER).send({ reportedId: b.id, reason: "spam" });

    expect(await idsOf(agentStranger, "/api/discover")).not.toContain(b.id);
    const friendsList = (await (await loginAgent(app, friendOfB)).get("/api/friends")).body.data;
    expect(friendsList.find((f) => f.userId === b.id).status).toBe("offline");
  });

  it("acepta el motivo recorded_without_consent", async () => {
    const { b, agentA } = await friends();
    const res = await agentA
      .post("/api/reports")
      .set(CLIENT_HEADER)
      .send({ reportedId: b.id, reason: "recorded_without_consent" });
    expect(res.status).toBe(201);
  });

  it("rechaza motivo desconocido, detalles largos y acciones sobre uno mismo", async () => {
    const { a, b, agentA } = await friends();
    const attempts = [
      agentA.post("/api/reports").set(CLIENT_HEADER).send({ reportedId: b.id, reason: "rude" }),
      agentA
        .post("/api/reports")
        .set(CLIENT_HEADER)
        .send({ reportedId: b.id, reason: "spam", details: "x".repeat(501) }),
      agentA.post("/api/reports").set(CLIENT_HEADER).send({ reportedId: a.id, reason: "spam" }),
      agentA.post(`/api/blocks/${a.id}`).set(CLIENT_HEADER),
    ];
    for (const res of await Promise.all(attempts)) {
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    }
    expect(await db("reports").where({ reporter_id: a.id })).toHaveLength(0);
    expect((await db("users").where({ id: b.id }).first()).status).toBe("active");
  });
});

describe("reportar durante una videollamada", () => {
  let server;

  beforeEach(async () => {
    await resetUserData();
    server = await startRealtimeServer();
    await server.app.locals.realtime.sessions.calls.ready;
  });

  afterEach(async () => {
    await server.close();
  });

  it("corta la llamada abierta del par con end_reason reported", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const matchId = await createMatch(a, b);
    // Filas por SQL, después de la limpieza de arranque del motor de llamadas.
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
      .returning("id");
    const [call] = await db("video_calls")
      .insert({ session_id: session.id, proposer_id: a.id, status: "active", started_at: now })
      .returning("id");

    const agentB = await loginAgent(server.app, b);
    const res = await agentB
      .post("/api/reports")
      .set(CLIENT_HEADER)
      .send({ reportedId: a.id, reason: "recorded_without_consent" });
    expect(res.status).toBe(201);
    const row = await db("video_calls").where({ id: call.id }).first();
    expect(row).toMatchObject({ status: "ended", end_reason: "reported" });
  });
});
