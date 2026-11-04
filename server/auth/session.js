import connectPgSimple from "connect-pg-simple";
import session from "express-session";
import pg from "pg";
import { config } from "../config.js";

const PgStore = connectPgSimple(session);

// Un solo pool y un solo store por proceso, aunque se creen varias apps (tests).
let store = null;

function getStore() {
  if (!store) {
    const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 5 });
    store = new PgStore({
      pool,
      tableName: "session",
      createTableIfMissing: false,
      pruneSessionInterval: config.isTest ? false : 900,
    });
    globalThis.tandleClosers ??= [];
    globalThis.tandleClosers.push(async () => {
      store.close();
      await pool.end();
      store = null;
    });
  }
  return store;
}

export function createSessionMiddleware() {
  if (!config.sessionSecret) {
    throw new Error("Falta SESSION_SECRET en .env");
  }
  return session({
    name: "tandle.sid",
    secret: config.sessionSecret,
    store: getStore(),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: config.isProduction,
      maxAge: config.sessionCookieMaxAgeMs,
    },
  });
}
