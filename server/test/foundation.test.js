import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createApp } from "../app.js";
import { config } from "../config.js";
import { AppError, validate } from "../lib/http.js";
import { sendMail } from "../lib/mailer.js";
import { CLIENT_HEADER } from "./helpers.js";

function mailFiles() {
  try {
    return readdirSync(config.mail.dir).filter((name) => name.endsWith(".json"));
  } catch {
    return [];
  }
}

describe("base del servidor", () => {
  it("rechaza un POST a /api sin X-Tandem-Client", async () => {
    const res = await request(createApp()).post("/api/lo-que-sea").send({});
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("CSRF_HEADER_MISSING");
  });

  it("con el header, una ruta inexistente responde 404 JSON", async () => {
    const res = await request(createApp()).post("/api/lo-que-sea").set(CLIENT_HEADER).send({});
    expect(res.status).toBe(404);
    expect(res.headers["content-type"]).toMatch(/json/);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("validate lanza AppError 422 con errores por campo", () => {
    let caught;
    try {
      validate(z.object({ a: z.string() }), {});
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(AppError);
    expect(caught.status).toBe(422);
    expect(caught.code).toBe("VALIDATION_ERROR");
    expect(caught.details.a).toBeDefined();
  });

  it("sendMail con transporte file escribe un JSON con las claves del formato", async () => {
    expect(config.mail.dir).toBe("tmp/mail-test");
    const before = new Set(mailFiles());
    await sendMail({ to: "x@example.test", subject: "s", text: "t", html: "<p>h</p>" });
    const created = mailFiles().filter((name) => !before.has(name));
    expect(created).toHaveLength(1);
    const mail = JSON.parse(readFileSync(path.join(config.mail.dir, created[0]), "utf8"));
    expect(Object.keys(mail).sort()).toEqual(["html", "sentAt", "subject", "text", "to"]);
    expect(mail.to).toBe("x@example.test");
  });

  it("createApp expone el middleware de sesión", () => {
    expect(typeof createApp().locals.sessionMiddleware).toBe("function");
  });
});
