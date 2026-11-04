import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import knex from "knex";
import pg from "pg";

// Helpers compartidos por los specs E2E. Playwright no carga .env: lo hace la primera línea.
// El servidor E2E (playwright.config.js) corre en el puerto 3100 contra DATABASE_URL_TEST.
export const BASE_URL = "http://localhost:3100";
export const TEST_PASSWORD = "password-123";
export const CLIENT_HEADER = {
  "X-Tandem-Client": "1",
};

const mailDir = path.resolve("tmp/mail-e2e");
let sequence = 0;

pg.types.setTypeParser(20, (value) => Number.parseInt(value, 10));
pg.types.setTypeParser(1082, (value) => value);

export const db = knex({
  client: "pg",
  connection: process.env.DATABASE_URL_TEST,
  pool: {
    min: 0,
    max: 3,
  },
});

export function uniqueEmail(prefix = "e2e") {
  sequence += 1;
  return `${prefix}-${Date.now()}-${process.pid}-${sequence}@example.test`;
}

// Crea un usuario en la base de test. Por defecto: verificado, con onboarding y nivel hechos,
// nativo es y aprendiendo en. Las opciones apagan cada condición.
export async function createReadyUser(options = {}) {
  const now = new Date();
  const password = options.password ?? TEST_PASSWORD;
  const row = {
    email: options.email ?? uniqueEmail(),
    password_hash: await bcrypt.hash(password, 4),
    display_name: options.displayName ?? "Persona E2E",
    birth_date: options.birthDate ?? "1995-05-05",
    role: options.role ?? "user",
    plan: options.plan ?? "free",
    status: options.status ?? "active",
    email_verified_at: options.verified === false ? null : now,
    native_language: options.native ?? "es",
    learning_language: options.learning ?? "en",
    level: options.level ?? "intermediate",
    timezone: options.timezone ?? "America/Argentina/Buenos_Aires",
    avatar_preset: "zeli",
    onboarding_completed_at: options.onboarded === false ? null : now,
    placement_completed_at: options.placed === false ? null : now,
  };
  const inserted = await db("users").insert(row).returning("*");
  const user = inserted[0];
  const interestKeys = options.interests ?? ["music", "travel", "food"];
  if (interestKeys.length > 0) {
    const interests = await db("interests").whereIn("key", interestKeys).select("id");
    const links = interests.map((item) => ({ user_id: user.id, interest_id: item.id }));
    await db("user_interests").insert(links);
  }
  return { ...user, password };
}

// Crea los dos likes y el match (user_a_id < user_b_id). Devuelve el id del match.
export async function createMatch(userA, userB) {
  await db("likes").insert([
    { from_user_id: userA.id, to_user_id: userB.id, kind: "like" },
    { from_user_id: userB.id, to_user_id: userA.id, kind: "like" },
  ]);
  const low = Math.min(userA.id, userB.id);
  const high = Math.max(userA.id, userB.id);
  const pair = { user_a_id: low, user_b_id: high };
  const inserted = await db("matches").insert(pair).returning("id");
  return inserted[0].id;
}

// Contexto de navegador nuevo (390x844, es-AR) con la sesión del usuario ya iniciada.
export async function loginContext(browser, user, options = {}) {
  const context = await browser.newContext({
    baseURL: BASE_URL,
    locale: "es-AR",
    viewport: {
      width: 390,
      height: 844,
    },
    ...options,
  });
  const res = await context.request.post("/api/auth/login", {
    data: { email: user.email, password: user.password },
    headers: CLIENT_HEADER,
  });
  if (res.status() !== 200) {
    throw new Error(`Login E2E fallo con ${res.status()}`);
  }
  return context;
}

// Token del último mail (formato { to, subject, text, html, sentAt }) enviado a `to`, o null.
export function latestMailToken(to) {
  if (!fs.existsSync(mailDir)) {
    return null;
  }
  const names = fs.readdirSync(mailDir).filter((name) => name.endsWith(".json"));
  names.sort();
  let token = null;
  for (const name of names) {
    const mail = JSON.parse(fs.readFileSync(path.join(mailDir, name), "utf8"));
    const match = /token=([A-Za-z0-9_-]+)/.exec(mail.text ?? "");
    if (mail.to === to && match) {
      token = match[1];
    }
  }
  return token;
}

export async function closeDb() {
  await db.destroy();
}
