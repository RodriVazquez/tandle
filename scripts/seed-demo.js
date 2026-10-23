import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import knex from "knex";
import knexConfig from "../knexfile.js";

// 6 usuarios demo listos para descubrir (respaldo de liquidez para la demo).
// Upsert por email: correrlo dos veces no duplica nada.
const DEMO_USERS = [
  {
    email: "demo1@tandem.demo",
    displayName: "Lucía",
    native: "es",
    learning: "en",
    level: "beginner",
    interests: ["music", "travel", "food", "movies"],
    timezone: "America/Argentina/Buenos_Aires",
    avatar: "fox",
    birthDate: "1998-03-14",
  },
  {
    email: "demo2@tandem.demo",
    displayName: "Mateo",
    native: "es",
    learning: "en",
    level: "intermediate",
    interests: ["sports", "technology", "gaming", "music"],
    timezone: "America/Mexico_City",
    avatar: "owl",
    birthDate: "1996-07-02",
  },
  {
    email: "demo3@tandem.demo",
    displayName: "Valentina",
    native: "es",
    learning: "en",
    level: "advanced",
    interests: ["books", "art", "travel", "science"],
    timezone: "Europe/Madrid",
    avatar: "cat",
    birthDate: "1993-11-21",
  },
  {
    email: "demo4@tandem.demo",
    displayName: "Emma",
    native: "en",
    learning: "es",
    level: "beginner",
    interests: ["music", "food", "travel", "nature"],
    timezone: "America/New_York",
    avatar: "dog",
    birthDate: "1999-01-30",
  },
  {
    email: "demo5@tandem.demo",
    displayName: "Jack",
    native: "en",
    learning: "es",
    level: "intermediate",
    interests: ["gaming", "technology", "sports", "movies"],
    timezone: "Europe/London",
    avatar: "panda",
    birthDate: "1995-05-17",
  },
  {
    email: "demo6@tandem.demo",
    displayName: "Olivia",
    native: "en",
    learning: "es",
    level: "advanced",
    interests: ["books", "art", "science", "fashion"],
    timezone: "Australia/Sydney",
    avatar: "koala",
    birthDate: "1992-09-09",
  },
];

export async function seedDemo(db, password) {
  const passwordHash = await bcrypt.hash(password, 10);
  const interestRows = await db("interests").select("id", "key");
  const interestIds = new Map(interestRows.map((row) => [row.key, row.id]));

  for (const demo of DEMO_USERS) {
    await db.transaction(async (trx) => {
      const now = trx.fn.now();
      const fields = {
        password_hash: passwordHash,
        display_name: demo.displayName,
        birth_date: demo.birthDate,
        status: "active",
        email_verified_at: now,
        native_language: demo.native,
        learning_language: demo.learning,
        level: demo.level,
        avatar_preset: demo.avatar,
        timezone: demo.timezone,
        onboarding_completed_at: now,
        placement_completed_at: now,
        updated_at: now,
      };
      const existing = await trx("users").whereRaw("lower(email) = ?", [demo.email]).first();
      let userId;
      if (existing) {
        await trx("users").where({ id: existing.id }).update(fields);
        userId = existing.id;
      } else {
        const inserted = await trx("users")
          .insert({ email: demo.email, ...fields })
          .returning("id");
        userId = inserted[0].id;
      }
      await trx("user_interests").where({ user_id: userId }).delete();
      await trx("user_interests").insert(
        demo.interests.map((key) => {
          const interestId = interestIds.get(key);
          if (!interestId) {
            throw new Error(`Interés inexistente "${key}": corré npm run db:seed primero`);
          }
          return { user_id: userId, interest_id: interestId };
        }),
      );
    });
  }
}

const runDirectly = path.resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url);

if (runDirectly) {
  const password = process.env.DEMO_PASSWORD;
  if (!password) {
    console.error("Falta DEMO_PASSWORD en .env");
    process.exit(1);
  }
  const db = knex(knexConfig);
  try {
    await seedDemo(db, password);
    console.log("6 usuarios demo listos");
  } finally {
    await db.destroy();
  }
}
