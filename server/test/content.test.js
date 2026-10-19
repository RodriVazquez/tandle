import { describe, expect, it } from "vitest";
import { seed } from "../../db/seeds/02_content.js";
import { db } from "../db.js";

const DIFFICULTIES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// Las claves de logros que fija el producto (blueprint §5).
const ACHIEVEMENT_KEYS = [
  "first_match",
  "first_session",
  "first_extended_session",
  "streak_3",
  "streak_7",
  "flashcards_50",
  "first_ai_session",
  "placement_done",
];

async function count(table) {
  const row = await db(table).count({ n: "*" }).first();
  return row.n;
}

describe("contenido sembrado", () => {
  for (const language of ["es", "en"]) {
    it(`test de nivel en ${language}: una pregunta por dificultad 1..10`, async () => {
      const rows = await db("placement_questions").where({ language }).orderBy("difficulty");
      expect(rows.map((row) => row.difficulty)).toEqual(DIFFICULTIES);
      for (const row of rows) {
        expect(row.options, row.key).toHaveLength(4);
        expect(row.correct_index, row.key).toBeGreaterThanOrEqual(0);
        expect(row.correct_index, row.key).toBeLessThanOrEqual(3);
        expect(row.prompt.length, row.key).toBeGreaterThan(0);
      }
    });
  }

  it("existen los 8 logros con nombre en ambos idiomas", async () => {
    const rows = await db("achievements").orderBy("sort_order");
    expect(rows.map((row) => row.key)).toEqual(ACHIEVEMENT_KEYS);
    for (const row of rows) {
      expect(row.name_es.length, row.key).toBeGreaterThan(0);
      expect(row.name_en.length, row.key).toBeGreaterThan(0);
    }
  });

  it("correr el seed dos veces no cambia los conteos", async () => {
    const before = [await count("placement_questions"), await count("achievements")];
    await seed(db);
    await seed(db);
    const after = [await count("placement_questions"), await count("achievements")];
    expect(after).toEqual(before);
  });
});
