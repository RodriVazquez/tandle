import request from "supertest";
import { describe, expect, it } from "vitest";
import { seed } from "../../db/seeds/01_catalog.js";
import { createApp } from "../app.js";
import { db } from "../db.js";

// Cada tabla que crea db/migrations/001_schema.js.
const TABLES = [
  "languages",
  "interests",
  "avatar_presets",
  "users",
  "user_interests",
  "auth_tokens",
  "session",
  "placement_questions",
  "placement_attempts",
  "topic_questions",
  "likes",
  "matches",
  "blocks",
  "reports",
  "tandem_sessions",
  "session_messages",
  "session_suggestions",
  "flashcards",
  "flashcard_states",
  "flashcard_reviews",
  "ai_sessions",
  "ai_messages",
  "achievements",
  "user_achievements",
  "activity_days",
];

describe("esquema y catálogo", () => {
  it("existe cada tabla del esquema 001", async () => {
    for (const table of TABLES) {
      expect(await db.schema.hasTable(table), table).toBe(true);
    }
  });

  it("el seed de catálogo es idempotente", async () => {
    await seed(db);
    await seed(db);
    const languages = await db("languages").orderBy("code").pluck("code");
    expect(languages).toEqual(["en", "es"]);
    const interests = await db("interests").select("name_es", "name_en");
    expect(interests).toHaveLength(12);
    for (const row of interests) {
      expect(row.name_es.length).toBeGreaterThan(0);
      expect(row.name_en.length).toBeGreaterThan(0);
    }
    const avatars = await db("avatar_presets").pluck("key");
    // Los ocho personajes de Tandle (migración 005).
    expect(avatars).toHaveLength(8);
  });

  it("la base de test usa codificación UTF8", async () => {
    const sql =
      "select pg_encoding_to_char(encoding) as enc from pg_database where datname = current_database()";
    const result = await db.raw(sql);
    expect(result.rows[0].enc, "recreá la base con ENCODING 'UTF8' (blueprint §10)").toBe("UTF8");
  });

  it("rechaza un usuario con el mismo idioma nativo y de aprendizaje", async () => {
    const row = {
      email: `same-lang-${Date.now()}@example.test`,
      password_hash: "x",
      display_name: "Prueba",
      birth_date: "1990-01-01",
      native_language: "es",
      learning_language: "es",
    };
    await expect(db("users").insert(row)).rejects.toThrow(/users_languages_differ/);
  });

  it("health informa la base arriba", async () => {
    const res = await request(createApp()).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ ok: true, db: "up" });
  });
});
