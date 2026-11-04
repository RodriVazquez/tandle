import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { config } from "../config.js";
import { db } from "../db.js";
import {
  CLIENT_HEADER,
  createUser,
  loginAgent,
  readLatestMail,
  resetUserData,
  uniqueEmail,
} from "./helpers.js";

function contactBody(overrides = {}) {
  return {
    name: "Persona de prueba",
    email: uniqueEmail("contacto"),
    reason: "Sugerencias 💭",
    message: "Me encantaría practicar también francés.",
    ...overrides,
  };
}

describe("API de contacto", () => {
  let app;

  beforeAll(async () => {
    await resetUserData();
    // Tope alto: este archivo manda más mensajes que el tope por defecto (el tope tiene su propio test).
    app = createApp({ contactRateLimitMax: 100 });
  });

  it("manda el mensaje por mail a la casilla del equipo, con Responder a quien escribe", async () => {
    const body = contactBody({ message: `Hola <b>equipo</b> ${Date.now()}` });
    const res = await request(app).post("/api/contact").set(CLIENT_HEADER).send(body);
    expect(res.status).toBe(202);
    expect(res.body).toEqual({ data: { sent: true } });

    const mail = readLatestMail(config.contact.toEmail);
    expect(mail).toMatchObject({ to: config.contact.toEmail, replyTo: body.email });
    expect(mail.subject).toBe("[Contacto Tandle] Sugerencias 💭");
    expect(mail.text).toContain(body.message);
    expect(mail.html).toContain("Hola &lt;b&gt;equipo&lt;/b&gt;");
  });

  it("guarda la consulta en contacts, sin cuenta si quien escribe no inició sesión", async () => {
    const body = contactBody({ message: `Guardada ${Date.now()}` });
    const res = await request(app).post("/api/contact").set(CLIENT_HEADER).send(body);
    expect(res.status).toBe(202);
    const row = await db("contacts").where({ message: body.message }).first();
    expect(row).toMatchObject({
      user_id: null,
      name: body.name,
      email: body.email,
      reason: body.reason,
      status: "new",
      answered_by: null,
      answered_at: null,
    });
  });

  it("con la sesión iniciada la consulta queda relacionada con la cuenta", async () => {
    const user = await createUser();
    const agent = await loginAgent(app, user);
    const body = contactBody({ message: `Con cuenta ${Date.now()}` });
    const res = await agent.post("/api/contact").set(CLIENT_HEADER).send(body);
    expect(res.status).toBe(202);
    const row = await db("contacts").where({ message: body.message }).first();
    expect(row.user_id).toBe(user.id);
  });

  it("rechaza campos vacíos o inválidos con VALIDATION_ERROR y el detalle por campo", async () => {
    const res = await request(app)
      .post("/api/contact")
      .set(CLIENT_HEADER)
      .send(contactBody({ email: "no-es-un-email", message: "   " }));
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(Object.keys(res.body.error.details)).toEqual(
      expect.arrayContaining(["email", "message"]),
    );
  });

  it("rechaza un mensaje de más de 1000 caracteres", async () => {
    const res = await request(app)
      .post("/api/contact")
      .set(CLIENT_HEADER)
      .send(contactBody({ message: "a".repeat(1001) }));
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("si el campo trampa viene lleno responde igual pero no manda el mail", async () => {
    const marker = `bot-${Date.now()}`;
    const res = await request(app)
      .post("/api/contact")
      .set(CLIENT_HEADER)
      .send(contactBody({ message: marker, website: "https://spam.example" }));
    expect(res.status).toBe(202);
    expect(readLatestMail(config.contact.toEmail)?.text ?? "").not.toContain(marker);
    expect(await db("contacts").where({ message: marker }).first()).toBeUndefined();
  });

  it("exige el header del cliente", async () => {
    const res = await request(app).post("/api/contact").send(contactBody());
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("CSRF_HEADER_MISSING");
  });

  it("supera el tope de mensajes y responde RATE_LIMITED", async () => {
    const limited = createApp({ contactRateLimitMax: 2 });
    for (let i = 0; i < 2; i += 1) {
      const ok = await request(limited).post("/api/contact").set(CLIENT_HEADER).send(contactBody());
      expect(ok.status).toBe(202);
    }
    const res = await request(limited).post("/api/contact").set(CLIENT_HEADER).send(contactBody());
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("RATE_LIMITED");
  });
});
