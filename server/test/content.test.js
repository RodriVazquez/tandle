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

// Los 12 intereses del catálogo (db/seeds/01_catalog.js).
const INTERESTS = [
  "music",
  "movies",
  "travel",
  "sports",
  "food",
  "books",
  "technology",
  "gaming",
  "art",
  "nature",
  "science",
  "fashion",
];
const LANGUAGES = ["en", "es"];
const LEVELS = ["beginner", "intermediate", "advanced"];
const MIN_QUESTIONS_PER_COMBINATION = 5;
const MIN_CARDS_PER_LANGUAGE = 80;
const MIN_CARDS_PER_LEVEL = 25;

const SEEDED_TABLES = ["placement_questions", "achievements", "topic_questions", "flashcards"];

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

  // Un assert por combinación: si falta contenido, el nombre del test dice cuál.
  describe("banco de preguntas de conversación", () => {
    for (const interest of INTERESTS) {
      for (const language of LANGUAGES) {
        for (const level of LEVELS) {
          it(`${interest} × ${language} × ${level}: al menos ${MIN_QUESTIONS_PER_COMBINATION}`, async () => {
            const row = await db("topic_questions as q")
              .join("interests as i", "i.id", "q.interest_id")
              .where({ "i.key": interest, "q.language": language, "q.level": level })
              .count({ n: "*" })
              .first();
            expect(row.n).toBeGreaterThanOrEqual(MIN_QUESTIONS_PER_COMBINATION);
          });
        }
      }
    }
  });

  for (const language of LANGUAGES) {
    it(`tarjetas en ${language}: mínimos por idioma y por nivel, sin campos vacíos`, async () => {
      const rows = await db("flashcards").where({ language });
      expect(rows.length).toBeGreaterThanOrEqual(MIN_CARDS_PER_LANGUAGE);
      for (const level of LEVELS) {
        const perLevel = rows.filter((row) => row.level === level).length;
        expect(perLevel, `${language}/${level}`).toBeGreaterThanOrEqual(MIN_CARDS_PER_LEVEL);
      }
      for (const row of rows) {
        expect(row.word.trim().length, row.key).toBeGreaterThan(0);
        expect(row.translation.trim().length, row.key).toBeGreaterThan(0);
        expect(row.example.trim().length, row.key).toBeGreaterThan(0);
      }
    });
  }

  it("correr el seed dos veces no cambia los conteos", async () => {
    const before = await Promise.all(SEEDED_TABLES.map(count));
    await seed(db);
    await seed(db);
    const after = await Promise.all(SEEDED_TABLES.map(count));
    expect(after).toEqual(before);
  });
});
