import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { db } from "../db.js";
import {
  CLIENT_HEADER,
  createUser,
  loginAgent,
  readLatestMail,
  resetUserData,
  tokenFromMail,
  uniqueEmail,
} from "./helpers.js";

function yearsAgo(years) {
  const date = new Date();
  date.setUTCFullYear(date.getUTCFullYear() - years);
  return date.toISOString().slice(0, 10);
}

function registerBody(overrides = {}) {
  return {
    email: uniqueEmail("reg"),
    password: "password-123",
    displayName: "Nueva persona",
    birthDate: "1995-05-05",
    ...overrides,
  };
}

describe("API de autenticación", () => {
  let app;

  beforeAll(async () => {
    await resetUserData();
    app = createApp();
  });

  it("registra a una persona adulta con hash bcrypt y mail de verificación", async () => {
    const body = registerBody();
    const res = await request(app).post("/api/auth/register").set(CLIENT_HEADER).send(body);
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe(body.email);
    expect(res.body.data.user.emailVerified).toBe(false);
    const row = await db("users").where({ email: body.email }).first();
    expect(row.password_hash.startsWith("$2")).toBe(true);
    expect(row.password_hash).not.toContain(body.password);
    // Arranca con uno de los personajes del catálogo, sorteado.
    const presets = await db("avatar_presets").pluck("key");
    expect(presets).toContain(row.avatar_preset);
    const mail = readLatestMail(body.email);
    expect(mail.text).toContain("/verificar?token=");
  });

  it("rechaza a una persona menor de 18 sin crear la cuenta", async () => {
    const body = registerBody({ birthDate: yearsAgo(17) });
    const res = await request(app).post("/api/auth/register").set(CLIENT_HEADER).send(body);
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("UNDERAGE");
    const rows = await db("users").where({ email: body.email });
    expect(rows).toHaveLength(0);
  });

  it("rechaza un email repetido aunque cambien las mayúsculas", async () => {
    const body = registerBody();
    await request(app).post("/api/auth/register").set(CLIENT_HEADER).send(body);
    const again = { ...body, email: body.email.toUpperCase() };
    const res = await request(app).post("/api/auth/register").set(CLIENT_HEADER).send(again);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EMAIL_TAKEN");
  });

  it("un token de verificación sirve una sola vez", async () => {
    const body = registerBody();
    await request(app).post("/api/auth/register").set(CLIENT_HEADER).send(body);
    const token = tokenFromMail(readLatestMail(body.email));
    const first = await request(app)
      .post("/api/auth/verify-email")
      .set(CLIENT_HEADER)
      .send({ token });
    expect(first.status).toBe(200);
    expect(first.body.data.user.emailVerified).toBe(true);
    const second = await request(app)
      .post("/api/auth/verify-email")
      .set(CLIENT_HEADER)
      .send({ token });
    expect(second.status).toBe(400);
    expect(second.body.error.code).toBe("TOKEN_INVALID");
  });

  it("un token vencido responde TOKEN_INVALID", async () => {
    const body = registerBody();
    await request(app).post("/api/auth/register").set(CLIENT_HEADER).send(body);
    const token = tokenFromMail(readLatestMail(body.email));
    const user = await db("users").where({ email: body.email }).first();
    await db("auth_tokens")
      .where({ user_id: user.id })
      .update({ expires_at: db.raw("now() - interval '1 minute'") });
    const res = await request(app)
      .post("/api/auth/verify-email")
      .set(CLIENT_HEADER)
      .send({ token });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("TOKEN_INVALID");
  });

  it("login pone la cookie HttpOnly respaldada en la tabla session y logout la corta", async () => {
    const user = await createUser();
    const agent = request.agent(app);
    const body = { email: user.email, password: user.password };
    const res = await agent.post("/api/auth/login").set(CLIENT_HEADER).send(body);
    expect(res.status).toBe(200);
    const cookie = (res.headers["set-cookie"] ?? []).find((value) =>
      value.startsWith("tandle.sid="),
    );
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
    const sessions = await db.raw(`select 1 from "session" where sess->>'userId' = ?`, [
      String(user.id),
    ]);
    expect(sessions.rows.length).toBeGreaterThan(0);
    expect((await agent.get("/api/auth/me")).status).toBe(200);
    const logout = await agent.post("/api/auth/logout").set(CLIENT_HEADER);
    expect(logout.status).toBe(204);
    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(401);
    expect(me.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("reset cambia la clave, rechaza la vieja y cierra las otras sesiones", async () => {
    const user = await createUser();
    const otherSession = await loginAgent(app, user);
    expect((await otherSession.get("/api/auth/me")).status).toBe(200);

    const forgot = await request(app)
      .post("/api/auth/forgot-password")
      .set(CLIENT_HEADER)
      .send({ email: user.email });
    expect(forgot.status).toBe(202);
    const token = tokenFromMail(readLatestMail(user.email));
    const reset = await request(app)
      .post("/api/auth/reset-password")
      .set(CLIENT_HEADER)
      .send({ token, password: "nueva-clave-456" });
    expect(reset.status).toBe(200);

    const oldLogin = await request(app)
      .post("/api/auth/login")
      .set(CLIENT_HEADER)
      .send({ email: user.email, password: user.password });
    expect(oldLogin.status).toBe(401);
    expect(oldLogin.body.error.code).toBe("INVALID_CREDENTIALS");
    expect((await otherSession.get("/api/auth/me")).status).toBe(401);

    const newLogin = await request(app)
      .post("/api/auth/login")
      .set(CLIENT_HEADER)
      .send({ email: user.email, password: "nueva-clave-456" });
    expect(newLogin.status).toBe(200);

    const reused = await request(app)
      .post("/api/auth/reset-password")
      .set(CLIENT_HEADER)
      .send({ token, password: "otra-clave-789" });
    expect(reused.status).toBe(400);
    expect(reused.body.error.code).toBe("TOKEN_INVALID");
  });

  it("forgot-password responde 202 aunque el email no exista", async () => {
    const res = await request(app)
      .post("/api/auth/forgot-password")
      .set(CLIENT_HEADER)
      .send({ email: "nadie@example.test" });
    expect(res.status).toBe(202);
    expect(readLatestMail("nadie@example.test")).toBeNull();
  });

  it("supera el tope de intentos y responde RATE_LIMITED", async () => {
    const limited = createApp({ authRateLimitMax: 3 });
    const body = { email: "nadie@example.test", password: "password-123" };
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const res = await request(limited).post("/api/auth/login").set(CLIENT_HEADER).send(body);
      expect(res.status).toBe(401);
    }
    const res = await request(limited).post("/api/auth/login").set(CLIENT_HEADER).send(body);
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("RATE_LIMITED");
  });
});
