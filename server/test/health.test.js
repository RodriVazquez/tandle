import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";

describe("GET /api/health", () => {
  it("responde 200 con ok=true", async () => {
    const res = await request(createApp()).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.data.ok).toBe(true);
  });

  it("responde 404 JSON para rutas /api desconocidas", async () => {
    const res = await request(createApp()).get("/api/no-existe");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});
