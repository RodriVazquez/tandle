import "dotenv/config";
import knex from "knex";
import pg from "pg";
import knexConfig from "../knexfile.js";

// Prepara la base de tests sin psql: la crea si falta, aplica migraciones y seeds,
// y vacia los datos de usuarios para que cada corrida empiece limpia. Idempotente.
const testUrl = process.env.DATABASE_URL_TEST;
if (!testUrl) {
  console.error("db:test:prepare: falta DATABASE_URL_TEST (copia .env.example a .env)");
  process.exit(1);
}

const databaseName = decodeURIComponent(new URL(testUrl).pathname.slice(1));
const adminUrl = new URL(testUrl);
adminUrl.pathname = "/postgres";

const admin = new pg.Client({ connectionString: adminUrl.toString() });
await admin.connect();
try {
  const sql = "select 1 from pg_database where datname = $1";
  const existing = await admin.query(sql, [databaseName]);
  if (existing.rowCount === 0) {
    const name = admin.escapeIdentifier(databaseName);
    const options = "encoding 'UTF8' lc_collate 'C' lc_ctype 'C' template template0";
    await admin.query(`create database ${name} ${options}`);
    console.log(`db:test:prepare: base ${databaseName} creada`);
  }
} finally {
  await admin.end();
}

const db = knex({
  ...knexConfig,
  connection: testUrl,
});

try {
  await db.migrate.latest();
  await db.seed.run();
  if (await db.schema.hasTable("users")) {
    await db.raw('truncate table "users", "session" restart identity cascade');
  }
  console.log(`db:test:prepare: ${databaseName} migrada, sembrada y limpia`);
} finally {
  await db.destroy();
}
