import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { config } from "../config.js";
import { CLIENT_HEADER, readLatestMail, uniqueEmail } from "./helpers.js";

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

  beforeAll(() => {
    app = createApp();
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
