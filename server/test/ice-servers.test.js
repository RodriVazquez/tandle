import request from "supertest";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { createIceProvider } from "../calls/ice.js";
import { db } from "../db.js";
import { createMatch, createUser, loginAgent, resetUserData } from "./helpers.js";

const STUN_ONLY = [{ urls: "stun:stun.cloudflare.com:3478" }];
const TURN = [{ urls: ["turn:turn.example:3478"], username: "u", credential: "c" }];

// fetch falso: nunca se llama a Cloudflare.
function fakeFetch(status, body) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

describe("createIceProvider", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("con credenciales pide TURN a Cloudflare, lo devuelve tal cual y lo cachea", async () => {
    const fake = fakeFetch(201, { iceServers: TURN });
    const ice = createIceProvider({ fetchImpl: fake, keyId: "k1", apiToken: "t1" });

    expect(await ice.getIceServers()).toEqual(TURN);
    expect(fake).toHaveBeenCalledTimes(1);
    const [url, init] = fake.mock.calls[0];
    expect(url).toBe(
      "https://rtc.live.cloudflare.com/v1/turn/keys/k1/credentials/generate-ice-servers",
    );
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer t1");
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(init.body).toBe('{"ttl":86400}');

    expect(await ice.getIceServers()).toEqual(TURN);
    expect(fake).toHaveBeenCalledTimes(1);
  });

  it("la caché vence a la hora", async () => {
    let clock = 0;
    const fake = fakeFetch(201, { iceServers: TURN });
    const ice = createIceProvider({
      fetchImpl: fake,
      keyId: "k1",
      apiToken: "t1",
      now: () => clock,
    });
    await ice.getIceServers();
    clock = 60 * 60 * 1000;
    await ice.getIceServers();
    expect(fake).toHaveBeenCalledTimes(2);
  });

  it("si Cloudflare falla devuelve sólo STUN y no loguea el token", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fake = fakeFetch(500, { error: "boom" });
    const ice = createIceProvider({ fetchImpl: fake, keyId: "k1", apiToken: "t1" });
    expect(await ice.getIceServers()).toEqual(STUN_ONLY);
    expect(warn).toHaveBeenCalled();
    const logged = warn.mock.calls.flat().join(" ");
    expect(logged).not.toContain("t1");
    expect(logged).toContain("500");

    // Sin caché del error: la siguiente vuelve a intentar.
    await ice.getIceServers();
    expect(fake).toHaveBeenCalledTimes(2);
  });

  it("una respuesta sin iceServers o un error de red también caen a STUN", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const noServers = createIceProvider({
      fetchImpl: fakeFetch(201, { other: true }),
      keyId: "k1",
      apiToken: "t1",
    });
    expect(await noServers.getIceServers()).toEqual(STUN_ONLY);
    const offline = createIceProvider({
      fetchImpl: vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
      keyId: "k1",
      apiToken: "t1",
    });
    expect(await offline.getIceServers()).toEqual(STUN_ONLY);
  });

  it("sin credenciales devuelve STUN sin llamar a fetch", async () => {
    // Valores explícitos: si se omitieran, saldrían del .env de quien corre el test.
    const fake = fakeFetch(201, { iceServers: TURN });
    const cases = [
      { keyId: "", apiToken: "" },
      { keyId: "k1", apiToken: "" },
      { keyId: "", apiToken: "t1" },
    ];
    for (const credentials of cases) {
      const ice = createIceProvider({ fetchImpl: fake, ...credentials });
      expect(await ice.getIceServers()).toEqual(STUN_ONLY);
    }
    expect(fake).not.toHaveBeenCalled();
  });
});

describe("GET /api/calls/ice-servers", () => {
  // 500 a propósito: con o sin credenciales en .env la respuesta esperada es STUN.
  let app;

  beforeAll(async () => {
    await resetUserData();
    app = createApp({ fetchImpl: fakeFetch(500, {}) });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("anónimo → 401", async () => {
    const res = await request(app).get("/api/calls/ice-servers");
    expect(res.status).toBe(401);
  });

  it("sin sesión abierta → 403 FORBIDDEN", async () => {
    const agent = await loginAgent(app, await createUser());
    const res = await agent.get("/api/calls/ice-servers");
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("participante de una sesión abierta → 200 con los servidores ICE", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const a = await createUser({ native: "es", learning: "en" });
    const b = await createUser({ native: "en", learning: "es" });
    const matchId = await createMatch(a, b);
    const now = new Date();
    await db("tandem_sessions").insert({
      match_id: matchId,
      inviter_id: a.id,
      invitee_id: b.id,
      first_language: "es",
      second_language: "en",
      started_at: now,
      phase_switch_at: now,
      scheduled_end_at: now,
    });
    const res = await (await loginAgent(app, b)).get("/api/calls/ice-servers");
    expect(res.status).toBe(200);
    expect(res.body.data.iceServers).toEqual(STUN_ONLY);
  });
});
