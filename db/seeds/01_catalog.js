const languages = [
  { code: "es", name_es: "Español", name_en: "Spanish", flag: "🇪🇸" },
  { code: "en", name_es: "Inglés", name_en: "English", flag: "🇬🇧" },
];

const interests = [
  { key: "music", name_es: "Música", name_en: "Music", emoji: "🎵" },
  { key: "movies", name_es: "Cine y series", name_en: "Movies & TV", emoji: "🎬" },
  { key: "travel", name_es: "Viajes", name_en: "Travel", emoji: "✈️" },
  { key: "sports", name_es: "Deportes", name_en: "Sports", emoji: "⚽" },
  { key: "food", name_es: "Cocina", name_en: "Food & cooking", emoji: "🍳" },
  { key: "books", name_es: "Libros", name_en: "Books", emoji: "📚" },
  { key: "technology", name_es: "Tecnología", name_en: "Technology", emoji: "💻" },
  { key: "gaming", name_es: "Videojuegos", name_en: "Gaming", emoji: "🎮" },
  { key: "art", name_es: "Arte", name_en: "Art", emoji: "🎨" },
  { key: "nature", name_es: "Naturaleza", name_en: "Nature", emoji: "🌿" },
  { key: "science", name_es: "Ciencia", name_en: "Science", emoji: "🔬" },
  { key: "fashion", name_es: "Moda", name_en: "Fashion", emoji: "👗" },
];

const avatars = [
  { key: "fox", label_es: "Zorro", label_en: "Fox", sort_order: 1 },
  { key: "owl", label_es: "Búho", label_en: "Owl", sort_order: 2 },
  { key: "cat", label_es: "Gato", label_en: "Cat", sort_order: 3 },
  { key: "dog", label_es: "Perro", label_en: "Dog", sort_order: 4 },
  { key: "panda", label_es: "Panda", label_en: "Panda", sort_order: 5 },
  { key: "koala", label_es: "Koala", label_en: "Koala", sort_order: 6 },
  { key: "penguin", label_es: "Pingüino", label_en: "Penguin", sort_order: 7 },
  { key: "rabbit", label_es: "Conejo", label_en: "Rabbit", sort_order: 8 },
  { key: "bear", label_es: "Oso", label_en: "Bear", sort_order: 9 },
  { key: "tiger", label_es: "Tigre", label_en: "Tiger", sort_order: 10 },
  { key: "frog", label_es: "Rana", label_en: "Frog", sort_order: 11 },
  { key: "whale", label_es: "Ballena", label_en: "Whale", sort_order: 12 },
];

const ENCODING_SQL =
  "select pg_encoding_to_char(encoding) as enc from pg_database where datname = current_database()";

export async function seed(knex) {
  const result = await knex.raw(ENCODING_SQL);
  const encoding = result.rows[0].enc;
  if (encoding !== "UTF8") {
    throw new Error(
      `La base usa la codificación ${encoding}; el catálogo necesita UTF8. Recreala con ENCODING 'UTF8' (blueprint §10, opción B).`,
    );
  }
  await knex("languages").insert(languages).onConflict("code").merge();
  await knex("interests").insert(interests).onConflict("key").merge();
  await knex("avatar_presets").insert(avatars).onConflict("key").merge();
}
