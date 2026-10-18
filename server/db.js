import knex from "knex";
import pg from "pg";
import { config } from "./config.js";

// int8 (ids bigserial y count) como number; date como string "YYYY-MM-DD" (sin zona horaria).
pg.types.setTypeParser(20, (value) => Number.parseInt(value, 10));
pg.types.setTypeParser(1082, (value) => value);

if (!config.databaseUrl) {
  throw new Error("Falta DATABASE_URL (o DATABASE_URL_TEST con NODE_ENV=test). Revisá .env");
}

export const db = knex({
  client: "pg",
  connection: config.databaseUrl,
  pool: { min: 0, max: 10 },
});

globalThis.tandemClosers ??= [];
globalThis.tandemClosers.push(() => db.destroy());
