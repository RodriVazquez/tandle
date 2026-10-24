import { existsSync } from "node:fs";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { db } from "../db.js";
import { absoluteUploadPath, saveUpload } from "../lib/uploads.js";
import { CLIENT_HEADER, createMatch, createUser, loginAgent, resetUserData } from "./helpers.js";

const MINUTE = 60_000;

async function insertSessionWithMessage(sender, partner) {
  const matchId = await createMatch(sender, partner);
  const start = Date.now() - 30 * MINUTE;
  const inserted = await db("tandem_sessions")
    .insert({
      match_id: matchId,
      inviter_id: sender.id,
      invitee_id: partner.id,
      first_language: "es",
      second_language: "en",
      started_at: new Date(start),
      phase_switch_at: new Date(start + 7 * MINUTE),
      scheduled_end_at: new Date(start + 15 * MINUTE),
      ended_at: new Date(start + 15 * MINUTE),
      end_reason: "completed",
    })
    .returning("id");
  const messages = await db("session_messages")
    .insert({ session_id: inserted[0].id, sender_id: sender.id, kind: "text", body: "Hola!" })
    .returning("id");
  return messages[0].id;
}

const sessionRowsOf = async (userId) =>
  (await db.raw(`select sid from "session" where sess->>'userId' = ?`, [String(userId)])).rows;

describe("borrado de cuenta con anonimización", () => {
  let app;

  beforeAll(async () => {
    await resetUserData();
    app = createApp();
  });

  it("con la contraseña incorrecta responde 401 y no cambia nada", async () => {
    const user = await createUser({ displayName: "Sigue Acá" });
    const agent = await loginAgent(app, user);
    const res = await agent.delete("/api/me").set(CLIENT_HEADER).send({ password: "otra-clave-1" });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
    const row = await db("users").where({ id: user.id }).first();
    expect(row).toMatchObject({ email: user.email, display_name: "Sigue Acá", status: "active" });
    expect((await agent.get("/api/auth/me")).status).toBe(200);

    const empty = await agent.delete("/api/me").set(CLIENT_HEADER).send({});
    expect(empty.status).toBe(422);
    expect(empty.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("anónimo recibe 401", async () => {
    const res = await request(app).delete("/api/me").set(CLIENT_HEADER).send({ password: "x" });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("con la contraseña correcta anonimiza, conserva los mensajes y bloquea el login", async () => {
    const user = await createUser({ native: "es", learning: "en" });
    const partner = await createUser({ native: "en", learning: "es" });
    const messageId = await insertSessionWithMessage(user, partner);
    const avatar = await saveUpload("avatars", Buffer.from("foto"), "png");
    await db("users")
      .where({ id: user.id })
      .update({ bio: "Me gusta viajar", avatar_path: avatar });
    const agent = await loginAgent(app, user);
    await loginAgent(app, user); // una segunda sesión abierta en otro dispositivo
    expect((await sessionRowsOf(user.id)).length).toBe(2);

    const res = await agent.delete("/api/me").set(CLIENT_HEADER).send({ password: user.password });
    expect(res.status).toBe(204);

    const row = await db("users").where({ id: user.id }).first();
    expect(row).toMatchObject({
      email: `deleted-${user.id}@deleted.invalid`,
      display_name: "Usuario eliminado",
      bio: null,
      avatar_preset: null,
      avatar_path: null,
      status: "deleted",
    });
    expect(row.deleted_at).not.toBeNull();
    expect(row.password_hash).not.toBe(user.password_hash);
    expect(existsSync(absoluteUploadPath(avatar))).toBe(false);
    expect(await sessionRowsOf(user.id)).toHaveLength(0);

    const message = await db("session_messages").where({ id: messageId }).first();
    expect(message).toMatchObject({ sender_id: user.id, body: "Hola!" });

    expect((await agent.get("/api/auth/me")).status).toBe(401);
    const login = await request(app)
      .post("/api/auth/login")
      .set(CLIENT_HEADER)
      .send({ email: user.email, password: user.password });
    expect(login.status).toBe(401);
    expect(login.body.error.code).toBe("INVALID_CREDENTIALS");
  });
});
