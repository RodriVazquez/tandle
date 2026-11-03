import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { db } from "../db.js";
import { createMatch, createUser, loginAgent, resetUserData } from "./helpers.js";

// Sesión entre A (invita) y B, insertada por SQL. `endedMinutesAgo` null = sigue abierta.
async function insertSession(matchId, a, b, { startedMinutesAgo, endedMinutesAgo }) {
  const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60 * 1000);
  const startedAt = minutesAgo(startedMinutesAgo);
  const inserted = await db("tandem_sessions")
    .insert({
      match_id: matchId,
      inviter_id: a.id,
      invitee_id: b.id,
      first_language: b.learning_language,
      second_language: a.learning_language,
      started_at: startedAt,
      phase_switch_at: new Date(startedAt.getTime() + 7.5 * 60 * 1000),
      scheduled_end_at: new Date(startedAt.getTime() + 15 * 60 * 1000),
      ended_at: endedMinutesAgo === null ? null : minutesAgo(endedMinutesAgo),
      end_reason: endedMinutesAgo === null ? null : "completed",
    })
    .returning("*");
  return inserted[0];
}

async function insertMessage(session, sender, body, secondsAfterStart) {
  await db("session_messages").insert({
    session_id: session.id,
    sender_id: sender.id,
    kind: "text",
    body,
    created_at: new Date(new Date(session.started_at).getTime() + secondsAfterStart * 1000),
  });
}

describe("API de lectura de sesiones", () => {
  let app;

  beforeAll(async () => {
    await resetUserData();
    app = createApp();
  });

  it("un participante recibe la sesión con sus mensajes en orden y senderName", async () => {
    const a = await createUser({ native: "es", learning: "en", displayName: "Ana" });
    const b = await createUser({ native: "en", learning: "es", displayName: "Ben" });
    const matchId = await createMatch(a, b);
    const session = await insertSession(matchId, a, b, {
      startedMinutesAgo: 30,
      endedMinutesAgo: 15,
    });
    // Insertados fuera de orden: la API los devuelve por fecha de creación.
    await insertMessage(session, b, "tercero", 90);
    await insertMessage(session, a, "primero", 10);
    await insertMessage(session, b, "segundo", 40);

    const res = await (await loginAgent(app, b)).get(`/api/sessions/${session.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.session).toMatchObject({
      id: session.id,
      inviterId: a.id,
      inviteeId: b.id,
      firstLanguage: "es",
      secondLanguage: "en",
      endReason: "completed",
      phase: 2,
    });
    expect(res.body.data.messages.map((m) => [m.body, m.senderName])).toEqual([
      ["primero", "Ana"],
      ["segundo", "Ben"],
      ["tercero", "Ben"],
    ]);
  });

  it("cualquier otro usuario recibe 404", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const outsider = await createUser();
    const matchId = await createMatch(a, b);
    const session = await insertSession(matchId, a, b, {
      startedMinutesAgo: 5,
      endedMinutesAgo: null,
    });

    const res = await (await loginAgent(app, outsider)).get(`/api/sessions/${session.id}`);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
    const missing = await (await loginAgent(app, a)).get("/api/sessions/999999999");
    expect(missing.status).toBe(404);
  });

  it("el historial trae sólo las sesiones terminadas, de la más nueva a la más vieja", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const matchId = await createMatch(a, b);
    const older = await insertSession(matchId, a, b, {
      startedMinutesAgo: 120,
      endedMinutesAgo: 105,
    });
    const newer = await insertSession(matchId, b, a, {
      startedMinutesAgo: 60,
      endedMinutesAgo: 50,
    });
    await insertSession(matchId, a, b, { startedMinutesAgo: 2, endedMinutesAgo: null });
    await insertMessage(older, a, "hola", 5);
    await insertMessage(newer, b, "hello", 5);

    const res = await (await loginAgent(app, a)).get(`/api/friends/${b.id}/sessions`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((s) => s.id)).toEqual([newer.id, older.id]);
    expect(res.body.data[0].durationSec).toBe(10 * 60);
    expect(res.body.data[1].durationSec).toBe(15 * 60);
    expect(res.body.data[0].messages.map((m) => m.body)).toEqual(["hello"]);
    expect(res.body.data[1].messages.map((m) => m.body)).toEqual(["hola"]);
    expect(res.body.data[0].calls).toEqual([]);
  });

  it("el historial trae las videollamadas de cada sesión (para sus avisos), sin las pendientes", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const matchId = await createMatch(a, b);
    const session = await insertSession(matchId, a, b, {
      startedMinutesAgo: 30,
      endedMinutesAgo: 15,
    });
    const at = (seconds) => new Date(new Date(session.started_at).getTime() + seconds * 1000);
    await db("video_calls").insert([
      {
        session_id: session.id,
        proposer_id: a.id,
        status: "rejected",
        created_at: at(60),
        ended_at: at(70),
      },
      {
        session_id: session.id,
        proposer_id: b.id,
        status: "ended",
        end_reason: "hangup",
        created_at: at(120),
        started_at: at(125),
        ended_at: at(300),
      },
    ]);

    const res = await (await loginAgent(app, a)).get(`/api/friends/${b.id}/sessions`);
    expect(res.status).toBe(200);
    const calls = res.body.data[0].calls;
    expect(calls.map((c) => [c.proposerId, c.status, c.endReason])).toEqual([
      [a.id, "rejected", null],
      [b.id, "ended", "hangup"],
    ]);
    expect(calls[1].at).toBe(at(300).toISOString());
  });

  it("también ve el historial tras deshacer el match", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const matchId = await createMatch(a, b);
    await insertSession(matchId, a, b, { startedMinutesAgo: 40, endedMinutesAgo: 25 });
    await db("matches").where({ id: matchId }).update({ unmatched_at: db.fn.now() });

    const res = await (await loginAgent(app, a)).get(`/api/friends/${b.id}/sessions`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  it("sin match entre los dos responde 404", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const stranger = await createUser({ native: "en", learning: "es" });
    const res = await (await loginAgent(app, a)).get(`/api/friends/${stranger.id}/sessions`);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});
