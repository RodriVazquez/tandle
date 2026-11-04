import "dotenv/config";
import { z } from "zod";

const emptyToUndefined = (value) => (value === "" ? undefined : value);
const optionalText = z.preprocess(emptyToUndefined, z.string().optional());
const positiveInt = (fallback) => z.coerce.number().int().positive().default(fallback);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: positiveInt(3000),
  APP_URL: z.url().default("http://localhost:5173"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  DATABASE_URL: optionalText,
  DATABASE_URL_TEST: optionalText,
  SESSION_SECRET: optionalText,
  BCRYPT_COST: positiveInt(12),
  AUTH_RATE_LIMIT_MAX: positiveInt(10),
  MAIL_TRANSPORT: z.enum(["file", "smtp"]).default("file"),
  MAIL_DIR: z.string().default("tmp/mail"),
  MAIL_FROM: z.string().default("Tandle <no-reply@example.com>"),
  SMTP_HOST: optionalText,
  SMTP_PORT: positiveInt(587),
  SMTP_USER: optionalText,
  SMTP_PASS: optionalText,
  CONTACT_TO_EMAIL: z.email().default("tandle.match@gmail.com"),
  CONTACT_RATE_LIMIT_MAX: positiveInt(5),
  UPLOAD_DIR: z.string().default("tmp/uploads"),
  ANTHROPIC_API_KEY: optionalText,
  AI_MODEL: z.string().default("claude-haiku-5-5"),
  AI_SESSION_MAX_SEC: positiveInt(900),
  AI_SESSION_MAX_USER_MSGS: positiveInt(30),
  AI_DAILY_SESSIONS_FREE: positiveInt(2),
  AI_DAILY_SESSIONS_PLUS: positiveInt(10),
  AI_GLOBAL_DAILY_SESSION_CAP: positiveInt(150),
  AI_DAILY_TRANSLATIONS_FREE: positiveInt(10),
  AI_DAILY_TRANSLATIONS_PLUS: positiveInt(50),
  AI_GLOBAL_DAILY_TRANSLATION_CAP: positiveInt(2000),
  AI_SESSION_SUGGESTIONS_FREE: positiveInt(1),
  AI_SESSION_SUGGESTIONS_PLUS: positiveInt(3),
  AI_GLOBAL_DAILY_SUGGESTION_CAP: positiveInt(300),
  SESSION_DURATION_SEC: positiveInt(900),
  INVITE_TTL_SEC: positiveInt(30),
  RECONNECT_GRACE_SEC: positiveInt(60),
  EXTENSION_WINDOW_SEC: positiveInt(30),
  STREAK_MIN_PEER_SESSION_SEC: positiveInt(600),
  STREAK_MIN_AI_USER_MSGS: positiveInt(5),
  STREAK_MIN_FLASHCARD_REVIEWS: positiveInt(10),
});

function productionProblems(env) {
  const problems = [];
  for (const key of ["DATABASE_URL", "SESSION_SECRET", "ANTHROPIC_API_KEY"]) {
    if (!env[key]) {
      problems.push(`${key} es obligatoria en producción`);
    }
  }
  const secret = env.SESSION_SECRET ?? "";
  if (secret && (secret.length < 32 || secret.startsWith("dev-only"))) {
    problems.push("SESSION_SECRET debe tener 32+ caracteres aleatorios");
  }
  if (env.MAIL_TRANSPORT !== "smtp") {
    problems.push("MAIL_TRANSPORT debe ser smtp en producción");
  }
  for (const key of ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"]) {
    if (env.MAIL_TRANSPORT === "smtp" && !env[key]) {
      problems.push(`${key} es obligatoria con MAIL_TRANSPORT=smtp`);
    }
  }
  if (!env.APP_URL.startsWith("https://")) {
    problems.push("APP_URL debe usar https en producción");
  }
  return problems;
}

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error(`Configuración inválida:\n${z.prettifyError(parsed.error)}`);
  process.exit(1);
}

const env = parsed.data;
const isProduction = env.NODE_ENV === "production";
const isTest = env.NODE_ENV === "test";

if (isProduction) {
  const problems = productionProblems(env);
  if (problems.length > 0) {
    console.error(`Configuración de producción inválida:\n- ${problems.join("\n- ")}`);
    process.exit(1);
  }
}

export const config = {
  env: env.NODE_ENV,
  isProduction,
  isTest,
  port: env.PORT,
  appUrl: env.APP_URL,
  logLevel: env.LOG_LEVEL,
  databaseUrl: isTest ? env.DATABASE_URL_TEST : env.DATABASE_URL,
  sessionSecret: env.SESSION_SECRET,
  sessionCookieMaxAgeMs: 30 * 24 * 60 * 60 * 1000,
  lastActiveThrottleMs: 60 * 1000,
  bcryptCost: env.BCRYPT_COST,
  authRateLimitMax: env.AUTH_RATE_LIMIT_MAX,
  authRateLimitWindowMs: 15 * 60 * 1000,
  tokens: {
    verifyEmailTtlSec: 24 * 60 * 60,
    resetPasswordTtlSec: 60 * 60,
  },
  mail: {
    transport: env.MAIL_TRANSPORT,
    dir: env.MAIL_DIR,
    from: env.MAIL_FROM,
    smtp: {
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  },
  // Formulario de Contacto: a qué casilla llegan los mensajes y cuántos puede mandar cada IP.
  contact: {
    toEmail: env.CONTACT_TO_EMAIL,
    rateLimitMax: env.CONTACT_RATE_LIMIT_MAX,
    rateLimitWindowMs: 60 * 60 * 1000,
  },
  uploadDir: env.UPLOAD_DIR,
  uploads: {
    maxBytes: 2 * 1024 * 1024,
    maxVoiceMs: 60 * 1000,
    maxIntroMs: 30 * 1000,
  },
  ai: {
    apiKey: env.ANTHROPIC_API_KEY,
    model: env.AI_MODEL,
    maxTokens: 1024,
    timeoutMs: 30 * 1000,
    sessionMaxSec: env.AI_SESSION_MAX_SEC,
    sessionMaxUserMsgs: env.AI_SESSION_MAX_USER_MSGS,
    dailySessionsFree: env.AI_DAILY_SESSIONS_FREE,
    dailySessionsPlus: env.AI_DAILY_SESSIONS_PLUS,
    globalDailySessionCap: env.AI_GLOBAL_DAILY_SESSION_CAP,
    dailyTranslationsFree: env.AI_DAILY_TRANSLATIONS_FREE,
    dailyTranslationsPlus: env.AI_DAILY_TRANSLATIONS_PLUS,
    globalDailyTranslationCap: env.AI_GLOBAL_DAILY_TRANSLATION_CAP,
    // Mensajes previos de la sesión que se mandan como contexto de una traducción.
    translationContextMessages: 10,
    translationMaxTokens: 1024,
    sessionSuggestionsFree: env.AI_SESSION_SUGGESTIONS_FREE,
    sessionSuggestionsPlus: env.AI_SESSION_SUGGESTIONS_PLUS,
    globalDailySuggestionCap: env.AI_GLOBAL_DAILY_SUGGESTION_CAP,
    // Mensajes previos de la sesión que se mandan como contexto de una sugerencia.
    suggestionContextMessages: 20,
    suggestionMaxTokens: 1024,
  },
  timings: {
    sessionDurationSec: env.SESSION_DURATION_SEC,
    phaseSwitchSec: Math.floor(env.SESSION_DURATION_SEC / 2),
    inviteTtlSec: env.INVITE_TTL_SEC,
    reconnectGraceSec: env.RECONNECT_GRACE_SEC,
    extensionWindowSec: env.EXTENSION_WINDOW_SEC,
  },
  streaks: {
    minPeerSessionSec: env.STREAK_MIN_PEER_SESSION_SEC,
    minAiUserMsgs: env.STREAK_MIN_AI_USER_MSGS,
    minFlashcardReviews: env.STREAK_MIN_FLASHCARD_REVIEWS,
  },
  flashcards: {
    newPerDay: 10,
    initialEase: 2.5,
  },
};
