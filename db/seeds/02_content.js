import { existsSync, readFileSync } from "node:fs";

// Contenido autorado en db/content/*.json. Se siembran sólo los archivos que existen: el banco de
// preguntas y las tarjetas llegan en el paso 14 sin tocar este seed. Upsert por `key`.
const BATCH_SIZE = 100;

function readContent(file) {
  const url = new URL(`../content/${file}`, import.meta.url);
  if (!existsSync(url)) {
    return null;
  }
  return JSON.parse(readFileSync(url, "utf8"));
}

async function upsert(knex, table, rows) {
  for (let start = 0; start < rows.length; start += BATCH_SIZE) {
    const batch = rows.slice(start, start + BATCH_SIZE);
    await knex(table).insert(batch).onConflict("key").merge();
  }
}

async function interestIdsByKey(knex) {
  const rows = await knex("interests").select("id", "key");
  return new Map(rows.map((row) => [row.key, row.id]));
}

const SOURCES = [
  {
    file: "placement.json",
    table: "placement_questions",
    toRow: (item) => ({
      key: item.key,
      language: item.language,
      difficulty: item.difficulty,
      prompt: item.prompt,
      options: JSON.stringify(item.options),
      correct_index: item.correctIndex,
    }),
  },
  {
    file: "topic-questions.json",
    table: "topic_questions",
    toRow: (item, interests) => {
      const interestId = interests.get(item.interest);
      if (!interestId) {
        throw new Error(`La fila ${item.key} usa el interés inexistente "${item.interest}"`);
      }
      return {
        key: item.key,
        language: item.language,
        interest_id: interestId,
        level: item.level,
        text: item.text,
      };
    },
  },
  {
    file: "flashcards.json",
    table: "flashcards",
    toRow: (item) => ({
      key: item.key,
      language: item.language,
      word: item.word,
      translation: item.translation,
      example: item.example,
      level: item.level,
    }),
  },
  {
    file: "achievements.json",
    table: "achievements",
    toRow: (item) => ({
      key: item.key,
      name_es: item.nameEs,
      name_en: item.nameEn,
      description_es: item.descriptionEs,
      description_en: item.descriptionEn,
      icon: item.icon,
      sort_order: item.sortOrder,
    }),
  },
];

export async function seed(knex) {
  const interests = await interestIdsByKey(knex);
  for (const source of SOURCES) {
    const items = readContent(source.file);
    if (items) {
      await upsert(
        knex,
        source.table,
        items.map((item) => source.toRow(item, interests)),
      );
    }
  }
}
