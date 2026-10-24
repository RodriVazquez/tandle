import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { createLogger } from "../lib/logger.js";
import { CLIENT_HEADER } from "./helpers.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function memoryLogger() {
  const lines = [];
  const logger = createLogger({ write: (line) => lines.push(line) });
  return { logger, lines, entries: () => lines.map((line) => JSON.parse(line)) };
}

describe("logs JSON y errores sin filtraciones", () => {
  let app;
  let memory;

  beforeAll(() => {
    memory = memoryLogger();
    app = createApp({
      logger: memory.logger,
      mountTestRoutes(testApp) {
        testApp.get("/api/test/boom", () => {
          throw new Error("boom");
        });
      },
    });
  });

  it("genera un X-Request-Id con formato UUID", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["x-request-id"]).toMatch(UUID);
  });

  it("repite un X-Request-Id entrante válido y descarta uno inválido", async () => {
    const valid = await request(app).get("/api/health").set("X-Request-Id", "abc-12345-def");
    expect(valid.headers["x-request-id"]).toBe("abc-12345-def");
    const invalid = await request(app).get("/api/health").set("X-Request-Id", "no válido!");
    expect(invalid.headers["x-request-id"]).toMatch(UUID);
  });

  it("loguea una línea JSON por request con id, método, ruta, estado y duración", async () => {
    await request(app).get("/api/health?x=1").set("X-Request-Id", "req-log-0001");
    const entry = memory.entries().find((line) => line.requestId === "req-log-0001");
    expect(entry).toMatchObject({
      level: "info",
      msg: "request",
      requestId: "req-log-0001",
      method: "GET",
      path: "/api/health",
      status: 200,
    });
    expect(typeof entry.durationMs).toBe("number");
    expect(entry.time).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    for (const line of memory.lines) {
      expect(line.endsWith("\n")).toBe(true);
    }
  });

  it("redacta secretos, también anidados", () => {
    const { logger, entries } = memoryLogger();
    logger.info("x", {
      password: "p",
      user: { email: "a@b.c", token: "t", Authorization: "Bearer z" },
      cookie: "tandem.sid=1",
    });
    const [entry] = entries();
    expect(entry.password).toBe("[redactado]");
    expect(entry.cookie).toBe("[redactado]");
    expect(entry.user).toEqual({
      email: "a@b.c",
      token: "[redactado]",
      Authorization: "[redactado]",
    });
    expect(JSON.stringify(entry)).not.toContain("Bearer z");
  });

  it("respeta el nivel mínimo: debug no se escribe con el nivel por defecto", () => {
    const { logger, lines } = memoryLogger();
    logger.debug("ruido");
    logger.warn("aviso");
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toMatchObject({ level: "warn", msg: "aviso" });
  });

  it("un error inesperado da 500 INTERNAL con requestId, sin stack ni el mensaje", async () => {
    const res = await request(app).get("/api/test/boom").set("X-Request-Id", "req-fail-0001");
    expect(res.status).toBe(500);
    expect(res.body.error).toMatchObject({ code: "INTERNAL", requestId: "req-fail-0001" });
    expect(res.text).not.toContain("boom");
    expect(res.text).not.toContain("stack");
    expect(res.text).not.toContain("at ");
    // El detalle queda sólo en el log, con el mismo request id.
    const logged = memory.entries().find((line) => line.msg === "unhandled_error");
    expect(logged).toMatchObject({ level: "error", requestId: "req-fail-0001" });
    expect(logged.err.message).toBe("boom");
  });

  it("los errores conocidos conservan su código y suman el requestId", async () => {
    const res = await request(app).get("/api/no-existe");
    expect(res.status).toBe(404);
    expect(res.body.error).toMatchObject({ code: "NOT_FOUND" });
    expect(res.body.error.requestId).toBe(res.headers["x-request-id"]);
    const csrf = await request(app).post("/api/auth/logout").send({});
    expect(csrf.status).toBe(403);
    expect(csrf.body.error.code).toBe("CSRF_HEADER_MISSING");
    const unauth = await request(app).post("/api/auth/logout").set(CLIENT_HEADER).send({});
    expect(unauth.body.error).toMatchObject({ code: "UNAUTHENTICATED" });
  });
});
