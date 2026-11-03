import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import bcrypt from "bcryptjs";
import { io as ioClient } from "socket.io-client";
import request from "supertest";
import { createApp } from "../app.js";
import { db } from "../db.js";

// Helpers compartidos por los tests de servidor. Contrato estable usado por los pasos 4 a 52.
export const TEST_PASSWORD = "password-123";
export const CLIENT_HEADER = {
  "X-Tandem-Client": "1",
};

const mailDir = path.resolve(process.env.MAIL_DIR ?? "tmp/mail-test");
let sequence = 0;

export function uniqueEmail(prefix = "user") {
  sequence += 1;
  return `${prefix}-${Date.now()}-${process.pid}-${sequence}@example.test`;
}

// Deja la base de test sin datos de usuarios; el contenido sembrado (catalogo, preguntas,
// tarjetas, logros) no referencia a users y se conserva.
// Código de Postgres para "deadlock detected".
const DEADLOCK = "40P01";

export async function resetUserData() {
  // El servidor realtime del test anterior puede seguir con consultas en vuelo al cerrarse (los
  // "disconnect" de sus sockets leen amigos para la presencia). Si esa lectura y el truncate toman
  // las tablas en distinto orden, Postgres corta uno con deadlock: se reintenta, porque para
  // entonces la otra consulta ya terminó.
  for (let attempt = 1; ; attempt += 1) {
    try {
      await db.raw('truncate table "users", "session" restart identity cascade');
      return;
    } catch (error) {
      if (error.code !== DEADLOCK || attempt >= 3) {
        throw error;
      }
    }
  }
}

// Ultimo mail enviado a `to` (formato del mailer: { to, subject, text, html, sentAt }).
export function readLatestMail(to) {
  if (!fs.existsSync(mailDir)) {
    return null;
  }
  const names = fs.readdirSync(mailDir).filter((name) => name.endsWith(".json"));
  names.sort();
  let latest = null;
  for (const name of names) {
    const mail = JSON.parse(fs.readFileSync(path.join(mailDir, name), "utf8"));
    if (mail.to === to) {
      latest = mail;
    }
  }
  return latest;
}

export function tokenFromMail(mail) {
  const match = /token=([A-Za-z0-9_-]+)/.exec(mail?.text ?? "");
  if (!match) {
    throw new Error("El mail no contiene un token");
  }
  return match[1];
}

// Crea un usuario directamente en la base. Por defecto: verificado, onboarding y nivel hechos,
// nativo es y aprendiendo en. Las opciones permiten apagar cada condicion.
export async function createUser(options = {}) {
  const now = new Date();
  const password = options.password ?? TEST_PASSWORD;
  const row = {
    email: options.email ?? uniqueEmail(),
    password_hash: await bcrypt.hash(password, 4),
    display_name: options.displayName ?? "Persona de prueba",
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

export async function loginAgent(app, user) {
  const agent = request.agent(app);
  const body = { email: user.email, password: user.password };
  const res = await agent.post("/api/auth/login").set(CLIENT_HEADER).send(body);
  if (res.status !== 200) {
    throw new Error(`Login fallo con ${res.status}: ${JSON.stringify(res.body)}`);
  }
  return agent;
}

// Cookie "tandle.sid=..." lista para usar como header en un cliente Socket.IO.
export async function loginCookie(app, user) {
  const body = { email: user.email, password: user.password };
  const res = await request(app).post("/api/auth/login").set(CLIENT_HEADER).send(body);
  if (res.status !== 200) {
    throw new Error(`Login fallo con ${res.status}: ${JSON.stringify(res.body)}`);
  }
  const cookies = res.headers["set-cookie"] ?? [];
  return cookies.map((value) => value.split(";")[0]).join("; ");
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

// Levanta app + Socket.IO en un puerto libre. Requiere server/realtime/io.js (paso 20+).
export async function startRealtimeServer(deps = {}) {
  const { attachRealtime } = await import("../realtime/io.js");
  const app = createApp(deps);
  const server = http.createServer(app);
  const io = attachRealtime(server, app);
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address();
  const close = async () => {
    await new Promise((resolve) => {
      io.close(() => resolve());
    });
  };
  return { app, io, url: `http://127.0.0.1:${port}`, close };
}

export function connectSocket(url, cookie) {
  const socket = ioClient(url, {
    extraHeaders: cookie ? { cookie } : {},
    reconnection: false,
    forceNew: true,
  });
  return new Promise((resolve, reject) => {
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", (error) => {
      socket.close();
      reject(error);
    });
  });
}

export function waitForEvent(socket, event, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`No llego el evento ${event} en ${timeoutMs} ms`));
    }, timeoutMs);
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}
