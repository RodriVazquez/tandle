import { describe, expect, it, vi } from "vitest";
import { ApiError, createApi } from "../src/lib/api.js";

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), { status });
}

describe("cliente HTTP", () => {
  it("post manda el header anti-CSRF, JSON y devuelve data", async () => {
    const fake = vi.fn(async () => jsonResponse({ data: { ok: 1 } }, 200));
    const result = await createApi(fake).post("/api/x", { a: 1 });
    expect(result).toEqual({ ok: 1 });
    const [path, init] = fake.mock.calls[0];
    expect(path).toBe("/api/x");
    expect(init.method).toBe("POST");
    expect(init.headers["X-Tandem-Client"]).toBe("1");
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(init.body).toBe('{"a":1}');
  });

  it("get no manda X-Tandem-Client", async () => {
    const fake = vi.fn(async () => jsonResponse({ data: { ok: 1 } }, 200));
    await createApi(fake).get("/api/x");
    const [, init] = fake.mock.calls[0];
    expect(init.method).toBe("GET");
    expect(init.headers["X-Tandem-Client"]).toBeUndefined();
  });

  it("un 4xx lanza ApiError con code, status y details", async () => {
    const body = { error: { code: "VALIDATION_ERROR", message: "x", details: { a: ["m"] } } };
    const fake = vi.fn(async () => jsonResponse(body, 422));
    const promise = createApi(fake).post("/api/x", { a: 1 });
    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 422,
      details: { a: ["m"] },
    });
  });

  it("un 204 devuelve null", async () => {
    const fake = vi.fn(async () => new Response(null, { status: 204 }));
    expect(await createApi(fake).del("/api/x")).toBeNull();
  });
});
