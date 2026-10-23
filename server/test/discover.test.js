import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { CLIENT_HEADER, createUser, loginAgent, resetUserData } from "./helpers.js";

// Persona que aprende español y habla inglés: compatible con `me` (es→en).
function englishSpeaker(options = {}) {
  return createUser({ native: "en", learning: "es", ...options });
}

async function feedIds(agent) {
  const res = await agent.get("/api/discover");
  expect(res.status).toBe(200);
  return res.body.data.map((candidate) => candidate.id);
}

async function matchesBetween(a, b) {
  return db("matches")
    .where({ user_a_id: Math.min(a.id, b.id), user_b_id: Math.max(a.id, b.id) })
    .count({ n: "*" })
    .first();
}

describe("descubrir, like/pass y match", () => {
  let app;
  const listeners = [];

  beforeAll(async () => {
    await resetUserData();
    app = createApp();
  });

  afterEach(() => {
    for (const listener of listeners.splice(0)) {
      events.off(EVENTS.MATCH_CREATED, listener);
    }
  });

  it("incluye sólo candidatos compatibles y visibles", async () => {
    const me = await createUser({
      native: "es",
      learning: "en",
      interests: ["music", "travel", "food"],
    });
    const compatible = await englishSpeaker({ interests: ["music", "art"] });
    const noShared = await englishSpeaker({ interests: ["gaming", "science", "fashion"] });
    const sameLanguages = await createUser({ native: "es", learning: "en", interests: ["music"] });
    const unverified = await englishSpeaker({ verified: false, interests: ["music"] });
    const hidden = await englishSpeaker({ status: "hidden", interests: ["music"] });
    const notPlaced = await englishSpeaker({ placed: false, interests: ["music"] });
    const blockedByMe = await englishSpeaker({ interests: ["music"] });
    const blockedMe = await englishSpeaker({ interests: ["music"] });
    await db("blocks").insert([
      { blocker_id: me.id, blocked_id: blockedByMe.id },
      { blocker_id: blockedMe.id, blocked_id: me.id },
    ]);

    const agent = await loginAgent(app, me);
    const res = await agent.get("/api/discover");
    const ids = res.body.data.map((c) => c.id);
    expect(ids).toContain(compatible.id);
    for (const excluded of [
      noShared,
      sameLanguages,
      unverified,
      hidden,
      notPlaced,
      blockedByMe,
      blockedMe,
    ]) {
      expect(ids).not.toContain(excluded.id);
    }
    const candidate = res.body.data.find((c) => c.id === compatible.id);
    expect(candidate).toMatchObject({
      displayName: compatible.display_name,
      nativeLanguage: "en",
      learningLanguage: "es",
      hasPhoto: false,
    });
    expect(candidate.age).toBeGreaterThanOrEqual(18);
    expect(candidate).not.toHaveProperty("email");
    const music = await db("interests").where({ key: "music" }).first();
    expect(candidate.sharedInterestIds).toEqual([music.id]);
  });

  it("ordena primero a quien comparte más intereses", async () => {
    const me = await createUser({
      native: "es",
      learning: "en",
      interests: ["books", "nature", "sports"],
    });
    const sharesOne = await englishSpeaker({ interests: ["books"] });
    const sharesTwo = await englishSpeaker({ interests: ["books", "nature"] });
    const ids = await feedIds(await loginAgent(app, me));
    expect(ids.indexOf(sharesTwo.id)).toBeGreaterThanOrEqual(0);
    expect(ids.indexOf(sharesTwo.id)).toBeLessThan(ids.indexOf(sharesOne.id));
  });

  it("después de un pass no vuelve a aparecer y un like responde 409", async () => {
    const me = await createUser({ native: "es", learning: "en" });
    const other = await englishSpeaker();
    const agent = await loginAgent(app, me);
    expect(await feedIds(agent)).toContain(other.id);

    const pass = await agent.post(`/api/discover/${other.id}/pass`).set(CLIENT_HEADER);
    expect(pass.status).toBe(204);
    expect(await feedIds(agent)).not.toContain(other.id);

    const like = await agent.post(`/api/discover/${other.id}/like`).set(CLIENT_HEADER);
    expect(like.status).toBe(409);
    expect(like.body.error.code).toBe("ALREADY_DECIDED");
  });

  it("like mutuo secuencial: matched en el segundo, una fila y un evento", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await englishSpeaker();
    const received = [];
    const listener = (payload) => received.push(payload);
    listeners.push(listener);
    events.on(EVENTS.MATCH_CREATED, listener);

    const agentA = await loginAgent(app, a);
    const agentB = await loginAgent(app, b);
    const first = await agentA.post(`/api/discover/${b.id}/like`).set(CLIENT_HEADER);
    expect(first.body.data).toEqual({ matched: false, matchId: null });
    const second = await agentB.post(`/api/discover/${a.id}/like`).set(CLIENT_HEADER);
    expect(second.status).toBe(200);
    expect(second.body.data.matched).toBe(true);
    expect((await matchesBetween(a, b)).n).toBe(1);
    expect(received).toEqual([
      { matchId: second.body.data.matchId, userIds: [Math.min(a.id, b.id), Math.max(a.id, b.id)] },
    ]);
    // Ya no se ven en el feed.
    expect(await feedIds(agentA)).not.toContain(b.id);
  });

  it("likes simultáneos crean exactamente un match y un evento", async () => {
    const a = await createUser({ native: "es", learning: "en" });
    const b = await englishSpeaker();
    const received = [];
    const listener = (payload) => received.push(payload);
    listeners.push(listener);
    events.on(EVENTS.MATCH_CREATED, listener);

    const agentA = await loginAgent(app, a);
    const agentB = await loginAgent(app, b);
    const [resA, resB] = await Promise.all([
      agentA.post(`/api/discover/${b.id}/like`).set(CLIENT_HEADER),
      agentB.post(`/api/discover/${a.id}/like`).set(CLIENT_HEADER),
    ]);
    expect([resA.status, resB.status]).toEqual([200, 200]);
    expect([resA.body.data.matched, resB.body.data.matched].filter(Boolean)).toHaveLength(1);
    expect((await matchesBetween(a, b)).n).toBe(1);
    expect(received).toHaveLength(1);
  });

  it("like a uno mismo, a alguien inexistente o bloqueado responde 404", async () => {
    const me = await createUser({ native: "es", learning: "en" });
    const blocked = await englishSpeaker();
    await db("blocks").insert({ blocker_id: blocked.id, blocked_id: me.id });
    const agent = await loginAgent(app, me);
    for (const target of [me.id, 999999999, blocked.id]) {
      const res = await agent.post(`/api/discover/${target}/like`).set(CLIENT_HEADER);
      expect(res.status, String(target)).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");
    }
  });

  it("sin test de nivel responde 403 PLACEMENT_REQUIRED", async () => {
    const user = await createUser({ placed: false });
    const agent = await loginAgent(app, user);
    const res = await agent.get("/api/discover");
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("PLACEMENT_REQUIRED");
  });
});
