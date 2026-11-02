import { existsSync } from "node:fs";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { config } from "../config.js";
import { db } from "../db.js";
import { absoluteUploadPath } from "../lib/uploads.js";
import { CLIENT_HEADER, createMatch, createUser, loginAgent, resetUserData } from "./helpers.js";

function upload(agent, { bytes = 1024, type = "audio/webm", durationMs = 12000 } = {}) {
  return agent
    .post("/api/me/intro-audio")
    .set(CLIENT_HEADER)
    .field("durationMs", String(durationMs))
    .attach("audio", Buffer.alloc(bytes, 1), { filename: "intro", contentType: type });
}

const pathOf = async (userId) =>
  (await db("users").where({ id: userId }).first("intro_audio_path")).intro_audio_path;

describe("audio de presentación del perfil", () => {
  let app;

  beforeAll(async () => {
    await resetUserData();
    app = createApp();
  });

  it("se sube, se escucha, se reemplaza borrando el anterior y se borra", async () => {
    const owner = await createUser();
    const agent = await loginAgent(app, owner);

    const first = await upload(agent);
    expect(first.status).toBe(200);
    expect(first.body.data.user.introAudioMs).toBe(12000);
    const firstPath = await pathOf(owner.id);
    expect(existsSync(absoluteUploadPath(firstPath))).toBe(true);

    const listen = await agent.get(`/api/users/${owner.id}/intro-audio`);
    expect(listen.status).toBe(200);
    expect(listen.headers["content-type"]).toContain("audio/webm");

    const second = await upload(agent, { type: "audio/mp4", durationMs: 5000 });
    expect(second.status).toBe(200);
    expect(second.body.data.user.introAudioMs).toBe(5000);
    const secondPath = await pathOf(owner.id);
    expect(secondPath).not.toBe(firstPath);
    expect(existsSync(absoluteUploadPath(firstPath))).toBe(false);

    const removed = await agent.delete("/api/me/intro-audio").set(CLIENT_HEADER);
    expect(removed.status).toBe(200);
    expect(removed.body.data.user.introAudioMs).toBeNull();
    expect(existsSync(absoluteUploadPath(secondPath))).toBe(false);
    expect((await agent.get(`/api/users/${owner.id}/intro-audio`)).status).toBe(404);
  });

  it("rechaza sin guardar nada: formato, tamaño, duración y sin archivo", async () => {
    const owner = await createUser();
    const agent = await loginAgent(app, owner);

    const wav = await upload(agent, { type: "audio/wav" });
    expect(wav.status).toBe(415);
    expect(wav.body.error.code).toBe("UNSUPPORTED_MEDIA");

    const big = await upload(agent, { bytes: config.uploads.maxBytes + 1 });
    expect(big.status).toBe(413);
    expect(big.body.error.code).toBe("PAYLOAD_TOO_LARGE");

    const long = await upload(agent, { durationMs: config.uploads.maxIntroMs + 1 });
    expect(long.status).toBe(422);
    expect(long.body.error.code).toBe("VALIDATION_ERROR");

    const empty = await agent
      .post("/api/me/intro-audio")
      .set(CLIENT_HEADER)
      .field("durationMs", "1000");
    expect(empty.status).toBe(422);
    expect(empty.body.error.code).toBe("VALIDATION_ERROR");

    expect(await pathOf(owner.id)).toBeNull();
  });

  it("lo escucha quien puede ver a esa persona; bloqueos y cuentas ocultas dan 404 salvo al admin", async () => {
    const owner = await createUser();
    await upload(await loginAgent(app, owner));
    const viewer = await createUser({ native: "en", learning: "es" });
    const viewerAgent = await loginAgent(app, viewer);
    const admin = await createUser({ role: "admin" });
    const adminAgent = await loginAgent(app, admin);

    expect((await viewerAgent.get(`/api/users/${owner.id}/intro-audio`)).status).toBe(200);

    await db("blocks").insert({ blocker_id: owner.id, blocked_id: viewer.id });
    const blocked = await viewerAgent.get(`/api/users/${owner.id}/intro-audio`);
    expect(blocked.status).toBe(404);
    expect(blocked.body.error.code).toBe("NOT_FOUND");
    await db("blocks").where({ blocker_id: owner.id }).delete();

    await db("users").where({ id: owner.id }).update({ status: "hidden" });
    expect((await viewerAgent.get(`/api/users/${owner.id}/intro-audio`)).status).toBe(404);
    expect((await adminAgent.get(`/api/users/${owner.id}/intro-audio`)).status).toBe(200);
  });

  it("Descubrir y Amigos informan la duración, y borrar la cuenta borra el archivo", async () => {
    const owner = await createUser({ native: "en", learning: "es", interests: ["science"] });
    const ownerAgent = await loginAgent(app, owner);
    await upload(ownerAgent, { durationMs: 8000 });
    const seeker = await createUser({ native: "es", learning: "en", interests: ["science"] });
    const seekerAgent = await loginAgent(app, seeker);

    const feed = await seekerAgent.get("/api/discover");
    expect(feed.status).toBe(200);
    const card = feed.body.data.find((candidate) => candidate.id === owner.id);
    expect(card.introAudioMs).toBe(8000);
    expect(feed.body.data.every((candidate) => "introAudioMs" in candidate)).toBe(true);

    const friend = await createUser({ native: "es", learning: "en", interests: ["science"] });
    await createMatch(owner, friend);
    const friends = await (await loginAgent(app, friend)).get("/api/friends");
    expect(friends.body.data.find((row) => row.userId === owner.id).introAudioMs).toBe(8000);

    const filePath = await pathOf(owner.id);
    const deleted = await ownerAgent
      .delete("/api/me")
      .set(CLIENT_HEADER)
      .send({ password: owner.password });
    expect(deleted.status).toBe(204);
    expect(await pathOf(owner.id)).toBeNull();
    expect(existsSync(absoluteUploadPath(filePath))).toBe(false);
  });

  it("sin sesión responde 401", async () => {
    const owner = await createUser();
    const res = await request(app).get(`/api/users/${owner.id}/intro-audio`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });
});
