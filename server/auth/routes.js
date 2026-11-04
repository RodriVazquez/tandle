import bcrypt from "bcryptjs";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { config } from "../config.js";
import { db } from "../db.js";
import { AppError, validate } from "../lib/http.js";
import { sendMail } from "../lib/mailer.js";
import { requireAuth, serializeUser } from "./guards.js";
import { consumeToken, createToken } from "./tokens.js";

const MIN_AGE = 18;

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
const passwordSchema = z.string().min(8).max(72);
const tokenSchema = z.string().min(1).max(200);

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(1).max(40),
  birthDate: z.iso.date(),
});
const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(72) });
const tokenBodySchema = z.object({ token: tokenSchema });
const forgotSchema = z.object({ email: emailSchema });
const resetSchema = z.object({ token: tokenSchema, password: passwordSchema });

// Años cumplidos a la fecha UTC de hoy.
function ageOn(birthDate, today = new Date()) {
  const [year, month, day] = birthDate.split("-").map(Number);
  let age = today.getUTCFullYear() - year;
  const beforeBirthday =
    today.getUTCMonth() + 1 < month ||
    (today.getUTCMonth() + 1 === month && today.getUTCDate() < day);
  if (beforeBirthday) {
    age -= 1;
  }
  return age;
}

function findByEmail(email) {
  return db("users").whereRaw("lower(email) = ?", [email]).first();
}

async function interestIdsOf(userId) {
  return db("user_interests")
    .where({ user_id: userId })
    .orderBy("interest_id")
    .pluck("interest_id");
}

async function startSession(req, userId) {
  await new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
  req.session.userId = userId;
  await new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}

async function sendVerificationMail(user) {
  const token = await createToken(user.id, "verify_email");
  const link = `${config.appUrl}/verificar?token=${token}`;
  await sendMail({
    to: user.email,
    subject: "Verifica tu email",
    text: `Abre este enlace para verificar tu email: ${link}`,
    html: `<p>Abre este enlace para verificar tu email:</p><p><a href="${link}">${link}</a></p>`,
  });
}

async function sendResetMail(user) {
  const token = await createToken(user.id, "reset_password");
  const link = `${config.appUrl}/restablecer?token=${token}`;
  await sendMail({
    to: user.email,
    subject: "Restablece tu contraseña",
    text: `Abre este enlace para elegir una contraseña nueva (vence en 1 hora): ${link}`,
    html: `<p>Abre este enlace para elegir una contraseña nueva (vence en 1 hora):</p><p><a href="${link}">${link}</a></p>`,
  });
}

export function createAuthRouter(deps = {}) {
  const router = Router();

  // Un limitador por router: cada createApp tiene su propio contador.
  const authLimiter = rateLimit({
    windowMs: config.authRateLimitWindowMs,
    limit: deps.authRateLimitMax ?? config.authRateLimitMax,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new AppError(429, "RATE_LIMITED", "Demasiados intentos. Probá en unos minutos.")),
  });

  router.post("/register", authLimiter, async (req, res) => {
    const body = validate(registerSchema, req.body);
    if (ageOn(body.birthDate) < MIN_AGE) {
      throw new AppError(422, "UNDERAGE", "Tenés que ser mayor de 18 años");
    }
    if (await findByEmail(body.email)) {
      throw new AppError(409, "EMAIL_TAKEN", "Ese email ya tiene cuenta");
    }
    const passwordHash = await bcrypt.hash(body.password, config.bcryptCost);
    // Cada cuenta nueva arranca con un personaje al azar: se ve mientras no suba una foto propia y
    // se puede cambiar en la bienvenida o en Perfil (esa elección se guarda y no se vuelve a sortear).
    const randomAvatar = await db("avatar_presets").orderByRaw("random()").first("key");
    let user;
    try {
      const inserted = await db("users")
        .insert({
          email: body.email,
          password_hash: passwordHash,
          display_name: body.displayName,
          birth_date: body.birthDate,
          avatar_preset: randomAvatar?.key ?? null,
        })
        .returning("*");
      user = inserted[0];
    } catch (error) {
      // Dos registros simultáneos con el mismo email: el índice único decide.
      if (error.code === "23505") {
        throw new AppError(409, "EMAIL_TAKEN", "Ese email ya tiene cuenta");
      }
      throw error;
    }
    await sendVerificationMail(user);
    await startSession(req, user.id);
    res.status(201).json({ data: { user: serializeUser(user, []) } });
  });

  router.post("/login", authLimiter, async (req, res) => {
    const body = validate(loginSchema, req.body);
    const user = await findByEmail(body.email);
    const valid =
      user &&
      user.status !== "deleted" &&
      (await bcrypt.compare(body.password, user.password_hash));
    if (!valid) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Email o contraseña incorrectos");
    }
    if (user.status === "suspended") {
      throw new AppError(403, "ACCOUNT_SUSPENDED", "Tu cuenta está suspendida");
    }
    const updated = await db("users")
      .where({ id: user.id })
      .update({ last_active_at: db.fn.now() })
      .returning("*");
    await startSession(req, user.id);
    res.json({ data: { user: serializeUser(updated[0], await interestIdsOf(user.id)) } });
  });

  router.post("/logout", requireAuth, async (req, res) => {
    const sessionId = req.sessionID;
    await new Promise((resolve, reject) => {
      req.session.destroy((error) => (error ? reject(error) : resolve()));
    });
    res.clearCookie("tandle.sid");
    await req.app.locals.realtime?.disconnectSession(req.user.id, sessionId);
    res.status(204).end();
  });

  router.get("/me", requireAuth, async (req, res) => {
    res.json({ data: { user: serializeUser(req.user, await interestIdsOf(req.user.id)) } });
  });

  router.post("/verify-email", async (req, res) => {
    const body = validate(tokenBodySchema, req.body);
    const userId = await consumeToken(body.token, "verify_email");
    if (!userId) {
      throw new AppError(400, "TOKEN_INVALID", "El enlace no es válido o venció");
    }
    const updated = await db("users")
      .where({ id: userId })
      .update({ email_verified_at: db.raw("coalesce(email_verified_at, now())") })
      .returning("*");
    res.json({ data: { user: serializeUser(updated[0], await interestIdsOf(userId)) } });
  });

  router.post("/resend-verification", authLimiter, requireAuth, async (req, res) => {
    if (!req.user.email_verified_at) {
      await sendVerificationMail(req.user);
    }
    res.status(202).json({ data: { sent: true } });
  });

  router.post("/forgot-password", authLimiter, async (req, res) => {
    const body = validate(forgotSchema, req.body);
    const user = await findByEmail(body.email);
    if (user && user.status !== "deleted") {
      await sendResetMail(user);
    }
    res.status(202).json({ data: { sent: true } });
  });

  router.post("/reset-password", authLimiter, async (req, res) => {
    const body = validate(resetSchema, req.body);
    const userId = await consumeToken(body.token, "reset_password");
    if (!userId) {
      throw new AppError(400, "TOKEN_INVALID", "El enlace no es válido o venció");
    }
    const passwordHash = await bcrypt.hash(body.password, config.bcryptCost);
    await db("users")
      .where({ id: userId })
      .update({ password_hash: passwordHash, updated_at: db.fn.now() });
    await db.raw(`delete from "session" where sess->>'userId' = ?`, [String(userId)]);
    res.json({ data: { ok: true } });
  });

  return router;
}
