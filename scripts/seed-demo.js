import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import knex from "knex";
import knexConfig from "../knexfile.js";

// 6 usuarios demo listos para descubrir (respaldo de liquidez para la demo), cada uno con su "Sobre
// mí": se vuelve a escribir en cada corrida, así no hay que cargarlo a mano al reiniciar la base.
// Upsert por email: correrlo dos veces no duplica nada.
const DEMO_USERS = [
  {
    email: "demo1@tandle.demo",
    displayName: "Lucía",
    bio: "Hi! 🇦🇷 I love music, movies, and trying new food. I’m learning English to travel and meet new people. 🎶",
    native: "es",
    learning: "en",
    level: "beginner",
    interests: ["music", "travel", "food", "movies"],
    timezone: "America/Argentina/Buenos_Aires",
    avatar: "zeli",
    birthDate: "1998-03-14",
  },
  {
    email: "demo2@tandle.demo",
    displayName: "Mateo",
    bio: "Dream gaming setup 🎮, endless tech videos, and music on repeat. Just trying to level up my English along the way 😂",
    native: "es",
    learning: "en",
    level: "intermediate",
    interests: ["sports", "technology", "gaming", "music"],
    timezone: "America/Mexico_City",
    avatar: "ode",
    birthDate: "1996-07-02",
  },
  {
    email: "demo3@tandle.demo",
    displayName: "Valentina",
    bio: "Bookstores, art museums, and random science facts are my kind of fun. 📚 Always curious, always learning — looking to make my English sound more natural!",
    native: "es",
    learning: "en",
    level: "advanced",
    interests: ["books", "art", "travel", "science"],
    timezone: "Europe/Madrid",
    avatar: "vex",
    birthDate: "1993-11-21",
  },
  {
    email: "demo4@tandle.demo",
    displayName: "Emma",
    bio: "Learning español one day at a time 🇪🇸💕 Love music, good food and sunny days. Mi próximo sueño: viajar por Latinoamérica! ✈️",
    native: "en",
    learning: "es",
    level: "beginner",
    interests: ["music", "food", "travel", "nature"],
    timezone: "America/New_York",
    avatar: "auri",
    birthDate: "1999-01-30",
  },
  {
    email: "demo5@tandle.demo",
    displayName: "Jack",
    bio: "Mi español mejora, pero todavía pierdo discusiones con Google Translate 😂 Gamer, fan de la tecnología y del deporte. También veo demasiadas películas. 🎮",
    native: "en",
    learning: "es",
    level: "intermediate",
    interests: ["gaming", "technology", "sports", "movies"],
    timezone: "Europe/London",
    avatar: "fenn",
    birthDate: "1995-05-17",
  },
  {
    email: "demo6@tandle.demo",
    displayName: "Olivia",
    bio: "Vengo de Australia, donde hasta los koalas parecen más relajados que yo 🐨 Me gustan el arte, los libros y los datos curiosos.",
    native: "en",
    learning: "es",
    level: "advanced",
    interests: ["books", "art", "science", "fashion"],
    timezone: "Australia/Sydney",
    avatar: "rue",
    birthDate: "1992-09-09",
  },
];

// Dos cuentas para probar sin dar permisos a mano después de reiniciar la base: un admin y una
// cuenta Plus. Mismo DEMO_PASSWORD; el email (otro dominio) las distingue de las 6 de arriba.
const STAFF_USERS = [
  {
    email: "admin@tandle.test",
    displayName: "Admin",
    bio: "Cuenta de administración para revisar reportes y planes.",
    role: "admin",
    native: "es",
    learning: "en",
    level: "advanced",
    interests: ["technology", "books", "travel", "music"],
    timezone: "America/Argentina/Buenos_Aires",
    avatar: "ode",
    birthDate: "1990-01-15",
  },
  {
    email: "plus@tandle.test",
    displayName: "Plus",
    bio: "Cuenta con plan Plus para probar los cupos más altos de la IA.",
    plan: "plus",
    native: "es",
    learning: "en",
    level: "intermediate",
    interests: ["movies", "food", "sports", "music"],
    timezone: "America/Argentina/Buenos_Aires",
    avatar: "ceri",
    birthDate: "1996-07-22",
  },
];

export async function seedDemo(db, password) {
  const passwordHash = await bcrypt.hash(password, 10);
  const interestRows = await db("interests").select("id", "key");
  const interestIds = new Map(interestRows.map((row) => [row.key, row.id]));

  for (const demo of [...DEMO_USERS, ...STAFF_USERS]) {
    await db.transaction(async (trx) => {
      const now = trx.fn.now();
      const fields = {
        password_hash: passwordHash,
        display_name: demo.displayName,
        bio: demo.bio,
        birth_date: demo.birthDate,
        status: "active",
        email_verified_at: now,
        native_language: demo.native,
        learning_language: demo.learning,
        level: demo.level,
        avatar_preset: demo.avatar,
        timezone: demo.timezone,
        ui_language: demo.native,
        onboarding_completed_at: now,
        placement_completed_at: now,
        updated_at: now,
        // Sólo las cuentas de STAFF_USERS fijan rol o plan: a los 6 demo no se les pisa lo que se
        // haya cambiado desde el panel.
        ...(demo.role && { role: demo.role }),
        ...(demo.plan && { plan: demo.plan }),
      };
      // Las bases creadas antes del cambio de nombre tienen los demo como @tandem.demo: se renombran
      // en lugar de duplicarlos.
      const legacy = demo.email.replace("@tandle.demo", "@tandem.demo");
      let existing = await trx("users").whereRaw("lower(email) = ?", [demo.email]).first();
      if (!existing && legacy !== demo.email) {
        existing = await trx("users").whereRaw("lower(email) = ?", [legacy]).first();
        if (existing) {
          await trx("users").where({ id: existing.id }).update({ email: demo.email });
        }
      }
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
    console.log(`Admin: ${STAFF_USERS[0].email} · Plus: ${STAFF_USERS[1].email}`);
  } finally {
    await db.destroy();
  }
}
