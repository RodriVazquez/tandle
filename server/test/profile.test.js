import { readdirSync } from "node:fs";
import path from "node:path";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { config } from "../config.js";
import { db } from "../db.js";
import { CLIENT_HEADER, createUser, loginAgent, resetUserData } from "./helpers.js";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function avatarFiles() {
  try {
    return readdirSync(path.resolve(config.uploadDir, "avatars"));
  } catch {
    return [];
  }
}

async function interestIds(count) {
  return db("interests").orderBy("id").limit(count).pluck("id");
}

describe("API de perfil", () => {
  let app;

  beforeAll(async () => {
    await resetUserData();
    app = createApp();
  });

  it("el catálogo es público y trae idiomas, intereses y avatares", async () => {
    const res = await request(app).get("/api/catalog");
    expect(res.status).toBe(200);
    expect(res.body.data.languages.map((l) => l.code)).toEqual(["en", "es"]);
    expect(res.body.data.interests).toHaveLength(12);
    expect(res.body.data.avatars.map((a) => a.key)).toEqual([
      "zeli",
      "ode",
      "vex",
      "auri",
      "fenn",
      "rue",
      "ceri",
      "eden",
    ]);
  });

  it("completa el onboarding con idiomas, intereses, avatar y zona horaria", async () => {
    const user = await createUser({ onboarded: false, placed: false, interests: [] });
    const agent = await loginAgent(app, user);
    const res = await agent
      .patch("/api/me/profile")
      .set(CLIENT_HEADER)
      .send({
        nativeLanguage: "es",
        learningLanguage: "en",
        interestIds: await interestIds(4),
        avatarPreset: "ode",
        timezone: "America/Argentina/Buenos_Aires",
        bio: "Hola",
      });
    expect(res.status).toBe(200);
    expect(res.body.data.user.onboardingCompleted).toBe(true);
    expect(res.body.data.user.interestIds).toHaveLength(4);
    const row = await db("users").where({ id: user.id }).first();
    expect(row.onboarding_completed_at).not.toBeNull();
  });

  it("al terminar el onboarding la interfaz pasa al idioma nativo, salvo que se elija otro", async () => {
    for (const [native, learning, extra, expected] of [
      ["en", "es", {}, "en"],
      ["es", "en", {}, "es"],
      ["en", "es", { uiLanguage: "es" }, "es"],
    ]) {
      const user = await createUser({ onboarded: false, placed: false, interests: [] });
      const agent = await loginAgent(app, user);
      const res = await agent
        .patch("/api/me/profile")
        .set(CLIENT_HEADER)
        .send({
          nativeLanguage: native,
          learningLanguage: learning,
          interestIds: await interestIds(3),
          avatarPreset: "ode",
          timezone: "UTC",
          ...extra,
        });
      expect(res.status).toBe(200);
      expect(res.body.data.user.uiLanguage).toBe(expected);
    }

    // Ya con el onboarding hecho, cambiar el idioma de la interfaz se respeta.
    const done = await createUser({ native: "en", learning: "es" });
    const agent = await loginAgent(app, done);
    const res = await agent.patch("/api/me/profile").set(CLIENT_HEADER).send({ uiLanguage: "es" });
    expect(res.body.data.user.uiLanguage).toBe("es");
  });

  it("acepta UTC como zona horaria", async () => {
    const user = await createUser();
    const agent = await loginAgent(app, user);
    const res = await agent.patch("/api/me/profile").set(CLIENT_HEADER).send({ timezone: "UTC" });
    expect(res.status).toBe(200);
  });

  it("cambiar los idiomas después del test vuelve a pedir el test", async () => {
    const user = await createUser({ native: "es", learning: "en" });
    const agent = await loginAgent(app, user);
    const res = await agent
      .patch("/api/me/profile")
      .set(CLIENT_HEADER)
      .send({ nativeLanguage: "en", learningLanguage: "es" });
    expect(res.status).toBe(200);
    expect(res.body.data.user.placementCompleted).toBe(false);
    expect(res.body.data.user.level).toBeNull();
  });

  describe("rechazos sin cambiar la fila", () => {
    const cases = [
      ["idiomas iguales", { learningLanguage: "es" }],
      ["2 intereses", { interestIds: "two" }],
      ["9 intereses", { interestIds: "nine" }],
      ["bio de 161 caracteres", { bio: "a".repeat(161) }],
      ["zona horaria desconocida", { timezone: "Mars/Base" }],
    ];

    for (const [name, body] of cases) {
      it(`responde 422 con ${name}`, async () => {
        const user = await createUser({ native: "es", learning: "en" });
        const agent = await loginAgent(app, user);
        const before = await db("users").where({ id: user.id }).first();
        const beforeInterests = await db("user_interests")
          .where({ user_id: user.id })
          .pluck("interest_id");
        const payload = { ...body };
        if (body.interestIds === "two") {
          payload.interestIds = await interestIds(2);
        }
        if (body.interestIds === "nine") {
          payload.interestIds = await interestIds(9);
        }
        const res = await agent.patch("/api/me/profile").set(CLIENT_HEADER).send(payload);
        expect(res.status).toBe(422);
        expect(res.body.error.code).toBe("VALIDATION_ERROR");
        const after = await db("users").where({ id: user.id }).first();
        expect(after).toEqual(before);
        const afterInterests = await db("user_interests")
          .where({ user_id: user.id })
          .pluck("interest_id");
        expect(afterInterests.sort()).toEqual(beforeInterests.sort());
      });
    }
  });

  describe("avatar", () => {
    it("guarda un PNG y lo sirve sólo a usuarios logueados", async () => {
      const user = await createUser();
      const agent = await loginAgent(app, user);
      const png = Buffer.concat([Buffer.from(PNG_SIGNATURE), Buffer.alloc(64, 1)]);
      const res = await agent
        .post("/api/me/avatar")
        .set(CLIENT_HEADER)
        .attach("avatar", png, { filename: "foto.png", contentType: "image/png" });
      expect(res.status).toBe(200);
      expect(res.body.data.user.hasPhoto).toBe(true);
      const row = await db("users").where({ id: user.id }).first();
      expect(row.avatar_path).toMatch(/^avatars\/.+\.png$/);

      const viewer = await loginAgent(app, await createUser());
      const image = await viewer.get(`/api/users/${user.id}/avatar`);
      expect(image.status).toBe(200);
      expect(image.headers["content-type"]).toMatch(/^image\/png/);

      const anonymous = await request(app).get(`/api/users/${user.id}/avatar`);
      expect(anonymous.status).toBe(401);
    });

    it("borrar la foto vuelve al personaje elegido y borra el archivo", async () => {
      const user = await createUser();
      await db("users").where({ id: user.id }).update({ avatar_preset: "rue" });
      const agent = await loginAgent(app, user);
      const png = Buffer.concat([Buffer.from(PNG_SIGNATURE), Buffer.alloc(64, 2)]);
      await agent
        .post("/api/me/avatar")
        .set(CLIENT_HEADER)
        .attach("avatar", png, { filename: "foto.png", contentType: "image/png" });
      const { avatar_path: saved } = await db("users").where({ id: user.id }).first();
      expect(avatarFiles()).toContain(path.basename(saved));

      const res = await agent.delete("/api/me/avatar").set(CLIENT_HEADER);
      expect(res.status).toBe(200);
      expect(res.body.data.user.hasPhoto).toBe(false);
      expect(res.body.data.user.avatarPreset).toBe("rue");
      expect(avatarFiles()).not.toContain(path.basename(saved));
      const image = await agent.get(`/api/users/${user.id}/avatar`);
      expect(image.status).toBe(404);
    });

    it("rechaza un archivo de más de 2 MB con 413 sin guardar nada", async () => {
      const user = await createUser();
      const agent = await loginAgent(app, user);
      const before = avatarFiles().length;
      const big = Buffer.concat([
        Buffer.from(PNG_SIGNATURE),
        Buffer.alloc(config.uploads.maxBytes + 1 - PNG_SIGNATURE.length),
      ]);
      const res = await agent
        .post("/api/me/avatar")
        .set(CLIENT_HEADER)
        .attach("avatar", big, { filename: "grande.png", contentType: "image/png" });
      expect(res.status).toBe(413);
      expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
      expect(avatarFiles().length).toBe(before);
    });

    it("rechaza bytes que no son imagen con 415 aunque el nombre diga .png", async () => {
      const user = await createUser();
      const agent = await loginAgent(app, user);
      const before = avatarFiles().length;
      const res = await agent
        .post("/api/me/avatar")
        .set(CLIENT_HEADER)
        .attach("avatar", Buffer.from("esto no es una imagen, es texto plano"), {
          filename: "falso.png",
          contentType: "image/png",
        });
      expect(res.status).toBe(415);
      expect(res.body.error.code).toBe("UNSUPPORTED_MEDIA");
      expect(avatarFiles().length).toBe(before);
    });
  });
});
