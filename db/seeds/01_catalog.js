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
  { key: "zeli", label_es: "Zeli", label_en: "Zeli", sort_order: 1 },
  { key: "ode", label_es: "Ode", label_en: "Ode", sort_order: 2 },
  { key: "vex", label_es: "Vex", label_en: "Vex", sort_order: 3 },
  { key: "auri", label_es: "Auri", label_en: "Auri", sort_order: 4 },
  { key: "fenn", label_es: "Fenn", label_en: "Fenn", sort_order: 5 },
  { key: "rue", label_es: "Rue", label_en: "Rue", sort_order: 6 },
  { key: "ceri", label_es: "Ceri", label_en: "Ceri", sort_order: 7 },
  { key: "eden", label_es: "Eden", label_en: "Eden", sort_order: 8 },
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
