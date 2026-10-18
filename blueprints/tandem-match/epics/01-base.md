# Epic 01: Base

> Existe un proyecto que construye, sirve el SPA, tiene el esquema completo en Postgres y autenticación con sesiones.

| | |
|---|---|
| **Epic id** | `01-base` |
| **Tasks** | `E1-T1` … `E1-T2` … `E1-T3` … `E1-T4` … `E1-T5` … `E1-T6` … `E1-T7` … `E1-T8` … `E1-T9` (pasos 1, 2, 3, 4, 5, 6, 7, 8, 9 del blueprint) |
| **Depends on** | nada — empezá acá (después del Bootstrap de §10 del blueprint) |
| **Unlocks** | `02-perfil` y, a través de él, todas las demás |
| **Parallel with** | ninguna (es la base de todo) |

No necesitás ningún otro archivo para completar esta épica. Todo lo de abajo se repite acá a propósito.

---

## Stack

SPA React 19 + Vite (JavaScript ESM, sin TypeScript) · React Router (modo declarativo, todo de
`"react-router"`) · TanStack Query · Tailwind v4 con tokens `@theme` en `client/src/styles.css` ·
Express 5 · express-session + connect-pg-simple (sesiones en Postgres) · Socket.IO en el mismo
proceso (presencia en memoria, una sola instancia) · Knex + PostgreSQL · zod · nodemailer · Anthropic
SDK (`claude-haiku-5-5`) · Vitest + supertest · Playwright · Biome · Railway.
Gestor de paquetes: `npm`. Runtime fijado en `.nvmrc` (24). Las versiones están en
`package-lock.json` — leelas, nunca adivines una. Shell: **bash** (Git Bash en Windows).

| Tarea | Comando |
|---|---|
| Dev | `npm run dev` (API :3000 + Vite :5173) |
| Formatear | `npm run format` |
| Lint | `npm run lint` |
| Test (un archivo) | `npm test -- server/test/<archivo>.test.js` |
| Test (todo) | `npm run db:test:prepare && npm test` |
| E2E (un spec) | `npm run db:test:prepare && npm run test:e2e -- e2e/<spec>.spec.js` |
| Build + smoke | `npm run build && npm run smoke` |
| Migrar / seeds | `npm run db:migrate` · `npm run db:seed` |
| Postgres local | `npm run db:up` / `npm run db:down` (Docker), o el Postgres nativo con `tandem`/`tandem` en `localhost:5432` |

**Gate:** `npm run format && npm run lint && npm run db:test:prepare && npm test` pasa antes de marcar
cualquier tarea como hecha.

Los tests de servidor y los E2E usan un Postgres real (`tandem_test`, de `DATABASE_URL_TEST`). El
archivo que lo define (`docker-compose.yml`) llegó con el `workspace/` y ya está en la raíz: no lo
escribís vos, y nunca reemplazás la base por un mock.

## Directory subtree

Sólo las partes que toca esta épica:

```
undefined
```

Todo lo que está fuera de este subárbol queda fuera de alcance. Si una tarea parece requerir editar un archivo que no aparece acá, pará y reportalo: significa que el límite de la épica está mal.

## Data model touched here

| Entity | Fields this epic adds or reads | Notes |
|---|---|---|
| todas (esquema completo) | las 25 tablas de `db/migrations/001_schema.js` | E1-T3 (paso 3) crea el esquema base; sólo la videollamada (paso 34) agrega la migración `002` |
| `languages`, `interests`, `avatar_presets` | catálogo sembrado | upsert por clave estable |
| `users`, `auth_tokens`, `session` | email, password_hash, birth_date, email_verified_at, status; tokens sha256; sesiones de connect-pg-simple | E1-T4 y E1-T5 (pasos 4–5) escriben y leen |

## Contracts

**Consumed** — ya existe, no lo reconstruyas:

| From | Interface | Guarantee |
|---|---|---|
| Bootstrap (§10) | `package.json`, configs, `server/test/helpers.js`, `e2e/helpers.js`, `scripts/*.js`, `e2e/shell.spec.js` | existen antes de E1-T1 y no se editan salvo que una tarea lo diga |

**Produced** — las épicas siguientes dependen de estas firmas exactas. Cambiar una las rompe:

| Export | Signature | Used by |
|---|---|---|
| `server/app.js` → `createApp` | `createApp(deps = {}) → express.Application` con `app.locals.sessionMiddleware` | todas las épicas |
| `server/config.js` → `config` | objeto congelado de §19.1 (timings, ai, streaks, uploads…) | todas |
| `server/db.js` → `db` | instancia knex (int8 → number, date → string) | todas |
| `server/lib/http.js` → `AppError`, `validate` | `new AppError(status, code, message, details?)`; `validate(schema, input) → data` o 422 | todas |
| `server/auth/guards.js` | `requireAuth`, `requireVerified`, `requireOnboarded`, `requirePlaced`, `requireAdmin`, `serializeUser`, `serializePublicUser` | 02–06 |
| `server/lib/mailer.js` → `sendMail` | `sendMail({ to, subject, text, html }) → Promise<void>` | — |
| `client/src/lib/api.js` | `api.get/post/patch/del`, `ApiError`, `useMe()` | 02–06 |
| `client/src/i18n/index.jsx` | `I18nProvider`, `useI18n() → { t, lang, setLang }` | 02–06 |
| `client/src/main.jsx` (registro de rutas) | cada página exporta `route = { path, layout, guard }`; `main.jsx` las descubre con `import.meta.glob` | 02–06 |
| `client/src/components/RequireAuth.jsx` | `RequireAuth({ guard, children })` con niveles `auth` < `verified` < `onboarded` < `placed`, más `admin` | 02–06 |
| `client/src/components/RealtimeRoot.jsx` | envuelve todos los layouts; vacío en el paso 7, el paso 22 le da contenido | 03–06 |

## Conventions that bite in this area

- Las versiones viven en `package-lock.json`; nunca instales otro paquete ni cambies un pin.
- Antes de `npm run lint` corré `npm run format`: Biome reformatea lo que escribiste.
- `knexfile.js` y los scripts cargan `.env` solos; no exportes variables a mano en la shell.
- Las migraciones se escriben a mano (`001_schema.js`); nunca `knex migrate:make`.

Reglas completas del proyecto: `CLAUDE.md`. Reglas por área: `.claude/rules/*.md`. Ambas están en la raíz del proyecto: el Bootstrap las copió desde el `workspace/` del bundle antes de la primera tarea.

---

## Tasks

En el mismo orden que `tasks.json`. Ese orden es el orden de construcción: trabajá de arriba hacia abajo y no reordenes por prioridad.

### `E1-T1` — Esqueleto, health y SPA servido por Express

**Depends on:** nada · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existe un servidor Express que responde /api/health y sirve el SPA compilado, con lint, tests y smoke del punto de entrada en verde. El contenido de los cinco archivos es literal y está completo abajo: copialo, corré `npm run format` y verificá. No agregues dependencias ni rutas; `config.js` ya trae todas las variables del proyecto con sus defaults para que ningún paso posterior tenga que tocarlo.

**Files**
- `server/config.js`
- `server/app.js`
- `server/index.js`
- `client/src/main.jsx`
- `server/test/health.test.js`

**Implementación**

El Bootstrap (§10) ya copió desde `workspace/` el `package.json` con todas las dependencias,
`vite.config.js`, `vitest.config.js`, `client/index.html`, `client/src/styles.css`,
`server/test/setup.js` y `scripts/smoke.js`. Este paso escribe exactamente estos cinco archivos con
este contenido (es el punto de entrada mínimo que ya corre de punta a punta), después ejecuta
`npm run format` y corre el Verify.

**1. `server/config.js`** — única lectura de `process.env`; todos los tiempos y límites del producto.
Ninguna variable es obligatoria fuera de producción: cada módulo que necesita un secreto lo exige
cuando se usa (`server/db.js` en el paso 3, `server/auth/session.js` en el paso 4).

```js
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
  MAIL_FROM: z.string().default("Tandem Match <no-reply@example.com>"),
  SMTP_HOST: optionalText,
  SMTP_PORT: positiveInt(587),
  SMTP_USER: optionalText,
  SMTP_PASS: optionalText,
  UPLOAD_DIR: z.string().default("tmp/uploads"),
  ANTHROPIC_API_KEY: optionalText,
  AI_MODEL: z.string().default("claude-haiku-5-5"),
  AI_SESSION_MAX_SEC: positiveInt(900),
  AI_SESSION_MAX_USER_MSGS: positiveInt(30),
  AI_DAILY_SESSIONS_FREE: positiveInt(2),
  AI_DAILY_SESSIONS_PLUS: positiveInt(10),
  AI_GLOBAL_DAILY_SESSION_CAP: positiveInt(150),
  SESSION_DURATION_SEC: positiveInt(900),
  INVITE_TTL_SEC: positiveInt(30),
  RECONNECT_GRACE_SEC: positiveInt(60),
  EXTENSION_WINDOW_SEC: positiveInt(30),
  SUGGESTION_IDLE_SEC: positiveInt(45),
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
  uploadDir: env.UPLOAD_DIR,
  uploads: {
    maxBytes: 2 * 1024 * 1024,
    maxVoiceMs: 60 * 1000,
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
  },
  timings: {
    sessionDurationSec: env.SESSION_DURATION_SEC,
    phaseSwitchSec: Math.floor(env.SESSION_DURATION_SEC / 2),
    inviteTtlSec: env.INVITE_TTL_SEC,
    reconnectGraceSec: env.RECONNECT_GRACE_SEC,
    extensionWindowSec: env.EXTENSION_WINDOW_SEC,
    suggestionIdleSec: env.SUGGESTION_IDLE_SEC,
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
```

**2. `server/app.js`** — `createApp()` sin dependencias todavía; el paso 4 le agrega `deps`.

```js
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(rootDir, "client", "dist");

const STATUS_CODES = {
  400: "BAD_REQUEST",
  401: "UNAUTHENTICATED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  413: "PAYLOAD_TOO_LARGE",
  415: "UNSUPPORTED_MEDIA",
  422: "VALIDATION_ERROR",
  429: "RATE_LIMITED",
};

function notFound(_req, _res, next) {
  const error = new Error("Ruta no encontrada");
  error.status = 404;
  error.code = "NOT_FOUND";
  next(error);
}

function errorHandler(err, _req, res, _next) {
  const status = Number.isInteger(err.status) ? err.status : 500;
  const hasCode = typeof err.code === "string" && /^[A-Z_]+$/.test(err.code);
  const code = hasCode && status !== 500 ? err.code : (STATUS_CODES[status] ?? "INTERNAL");
  const message = status === 500 ? "Error interno del servidor" : err.message;
  if (status === 500) {
    console.error(err);
  }
  const body = { error: { code, message } };
  if (err.details) {
    body.error.details = err.details;
  }
  res.status(status).json(body);
}

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ data: { ok: true } });
  });

  // Routers de la API: se montan aquí, antes del 404 JSON de /api.

  app.use("/api", notFound);

  if (existsSync(distDir)) {
    app.use(express.static(distDir, { index: false }));
    app.get("/{*splat}", (_req, res) => {
      res.set("Cache-Control", "no-cache");
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.use(errorHandler);
  return app;
}
```

**3. `server/index.js`** — el punto de entrada que corren `npm start`, `npm run smoke` y Playwright.

```js
import http from "node:http";
import { createApp } from "./app.js";
import { config } from "./config.js";

const app = createApp();
const server = http.createServer(app);

server.listen(config.port, () => {
  console.log(JSON.stringify({ level: "info", msg: "server_listening", port: config.port }));
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
```

**4. `client/src/main.jsx`** — stub del SPA (el paso 2 lo reemplaza por providers y rutas).

```jsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

function Placeholder() {
  return (
    <main>
      <h1>Tandem Match</h1>
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Placeholder />
  </StrictMode>,
);
```

**5. `server/test/health.test.js`**

```js
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";

describe("GET /api/health", () => {
  it("responde 200 con ok=true", async () => {
    const res = await request(createApp()).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.data.ok).toBe(true);
  });

  it("responde 404 JSON para rutas /api desconocidas", async () => {
    const res = await request(createApp()).get("/api/no-existe");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});
```

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** se ejecuta `npm run lint` **THE SYSTEM SHALL** salir con código 0, con Biome revisando todo el proyecto y omitiendo `blueprints/`.
2. **WHEN** `GET /api/health` llega a `createApp()` vía supertest **THE SYSTEM SHALL** responder 200 con `data.ok` igual a `true`.
3. **WHEN** `GET /api/no-existe` llega a `createApp()` **THE SYSTEM SHALL** responder 404 en JSON con `error.code` igual a `"NOT_FOUND"`, nunca el HTML del SPA.
4. **WHEN** se ejecuta `npm run build` **THE SYSTEM SHALL** salir con 0 y escribir `client/dist/index.html`.
5. **WHEN** se ejecuta `npm run smoke` **THE SYSTEM SHALL** arrancar `node server/index.js`, recibir 200 de `/api/health` y HTML 200 con `<div id="root">` en `/` y en `/descubrir`, detener el servidor y salir con 0.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                             # expect: exit 0
npm test -- server/test/health.test.js   # expect: exit 0, 0 failed
npm run build                            # expect: exit 0
test -f client/dist/index.html           # expect: exit 0
npm run smoke                            # expect: exit 0, imprime "smoke: OK"
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 01: scaffold (E1-T1)"   # lo ejecuta el equipo, no el agente
git tag step-01-scaffold   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-01-scaffold   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 02 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-01-scaffold
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E1-T2` — Tema sin parpadeo, i18n, landing y registro de rutas

**Depends on:** `E1-T1` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen la landing pública bilingüe, el proveedor i18n con diccionarios es/en, el AppShell con la barra inferior de 4 tabs y el registro automático de páginas, con el tema aplicado antes del primer pintado. El spec `e2e/shell.spec.js` y los tokens de `client/src/styles.css` ya existen (vinieron con el `workspace/`): son el contrato, no los edites. `main.jsx` queda como registro de rutas con `import.meta.glob`: de acá en adelante cada página se agrega exportando `route`, sin tocar `main.jsx` (salvo la guarda del paso 7).

**Files**
- `client/src/main.jsx`
- `client/src/i18n/index.jsx`
- `client/src/components/AppShell.jsx`
- `client/src/pages/LandingPage.jsx`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Los tokens de diseño (`client/src/styles.css`) y el script de tema anti-parpadeo
(`client/index.html`) ya llegaron con el `workspace/`; no los dupliques. El spec que gatea este paso,
`e2e/shell.spec.js`, también viene del `workspace/` y es el contrato: implementá hasta que pase sin
editarlo.

1. **`client/src/i18n/index.jsx`** — `I18nProvider`, `useI18n()` → `{ t, lang, setLang }`.
   - Idioma inicial: `localStorage["tandem.lang"]` si vale `es` o `en`; si no,
     `navigator.language` que empiece con `en` → `en`; cualquier otro → `es`.
   - `setLang(lang)` guarda en `localStorage["tandem.lang"]` y pone `document.documentElement.lang`.
     En el montaje también se fija `document.documentElement.lang` al idioma inicial.
   - `t(key, vars)` busca la clave en el diccionario activo y reemplaza `{nombre}` por
     `vars.nombre`. Clave inexistente → devuelve la clave y `console.warn` sólo en desarrollo.
   - Envolvé todo `localStorage` en `try/catch` (modo privado).
2. **`client/src/i18n/es.json`** y **`client/src/i18n/en.json`** — mismas claves, estos valores
   literales (los specs E2E leen los marcados con *). Cada paso de cliente posterior agrega sus
   claves en los dos archivos a la vez.

| Clave | es | en |
|---|---|---|
| `app.name` | Tandem Match | Tandem Match |
| `landing.title` | Intercambio de idiomas, de persona a persona | Language exchange, person to person |
| `landing.subtitle` | Practicá con hablantes nativos que aprenden tu idioma. | Practice with native speakers who are learning your language. |
| `landing.register` * | Crear cuenta | Create account |
| `landing.login` * | Entrar | Log in |
| `nav.label` * | Navegación principal | Main navigation |
| `nav.discover` * | Descubrir | Discover |
| `nav.friends` * | Amigos | Friends |
| `nav.practice` * | Practicar | Practice |
| `nav.profile` * | Perfil | Profile |
| `common.skip` | Saltar al contenido | Skip to content |
| `common.loading` | Cargando… | Loading… |
| `common.error` | Algo salió mal. Probá de nuevo. | Something went wrong. Please try again. |
| `common.retry` | Reintentar | Retry |
| `common.comingSoon` | Muy pronto | Coming soon |
| `common.notFound` | Página no encontrada | Page not found |

3. **`client/src/components/AppShell.jsx`** — layout de la app autenticada.
   - Link "Saltar al contenido" (`common.skip`, visible al recibir foco) a `#contenido`.
   - `<main id="contenido" className="mx-auto w-full max-w-[480px] px-4 pt-4 pb-24">` con
     `<Outlet />` de `react-router`.
   - Barra inferior fija `<nav aria-label={t("nav.label")}>` centrada a 480px con 4 `NavLink`:
     `/descubrir`, `/amigos`, `/practicar`, `/perfil` (textos `nav.*`), cada uno con icono SVG
     inline `aria-hidden` + texto, `min-h-11`, activo con `text-primary` (NavLink pone
     `aria-current="page"`).
   - Exporta también `TabPlaceholder({ titleKey })` (un `h1` con `t(titleKey)` y el texto
     `common.comingSoon`) y `NotFound()` (un `main` con `h1` `common.notFound` y un link a `/`).
4. **`client/src/pages/LandingPage.jsx`** — `export const route = { path: "/", layout: "bare",
   guard: "public" };` y el componente por defecto: `<main className="mx-auto flex min-h-dvh w-full
   max-w-[480px] flex-col justify-center gap-6 px-4">` con un único `h1` (`landing.title`), el
   subtítulo y dos `Link` con forma de botón pill `min-h-11 inline-flex items-center justify-center
   rounded-full px-6`: `/registro` (`landing.register`, `bg-primary-strong text-on-primary`) y
   `/entrar` (`landing.login`, borde `border-border`).
5. **`client/src/main.jsx`** — reemplaza el stub y queda como **registro de rutas** (las páginas
   nuevas se agregan sin editarlo; la única edición posterior es la guarda del paso 7):
   - `import "@fontsource-variable/plus-jakarta-sans";` y `import "./styles.css";`
   - `const pages = import.meta.glob("./pages/**/*.jsx", { eager: true });` → por cada módulo con
     `route` exportado arma `{ ...mod.route, Component: mod.default }`; los módulos sin `route`
     (subcomponentes) se ignoran. Contrato de `route`: `path` (string de React Router), `layout`
     (`"bare"` sin barra inferior | `"app"` dentro de `AppShell`), `guard` (`"public"` | `"auth"` |
     `"verified"` | `"onboarded"` | `"placed"` | `"admin"`; se aplica desde el paso 7).
   - Para cada tab (`/descubrir`, `/amigos`, `/practicar`, `/perfil`) que ninguna página registró,
     agrega una ruta `layout: "app"` con `<TabPlaceholder titleKey="nav.…" />`.
   - Árbol: `<StrictMode><QueryClientProvider client={queryClient}><I18nProvider><BrowserRouter>`
     y dentro, exactamente:

```jsx
<Routes>
  {bareRoutes.map((r) => (
    <Route key={r.path} path={r.path} element={<r.Component />} />
  ))}
  <Route element={<AppShell />}>
    {appRoutes.map((r) => (
      <Route key={r.path} path={r.path} element={<r.Component />} />
    ))}
  </Route>
  <Route path="*" element={<NotFound />} />
</Routes>
```

     (`bareRoutes`/`appRoutes` = páginas registradas filtradas por `layout`, más los placeholders
     de tabs en `appRoutes`). El paso 7 agrega las guardas y la raíz de tiempo real alrededor. `BrowserRouter`, `Routes`, `Route` de `"react-router"`
     (nunca `react-router-dom`); `QueryClient` de `@tanstack/react-query` con `retry: 1`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** se pide `GET /` **THE SYSTEM SHALL** devolver HTML cuyo script inline que lee `tandem.theme` aparece antes de `<body`.
2. **WHEN** el navegador prefiere modo oscuro y no hay `tandem.theme` guardado **THE SYSTEM SHALL** poner `data-theme="dark"` en `<html>`, y con `tandem.theme` igual a `light` SHALL poner `data-theme="light"`.
3. **WHEN** el locale del navegador es `en-US` **THE SYSTEM SHALL** poner `<html lang="en">` y mostrar el link "Create account"; con `es-AR` SHALL mostrar "Crear cuenta" y "Entrar" con `lang="es"`.
4. **WHEN** la landing se muestra a 375px de ancho **THE SYSTEM SHALL** tener 0 px de scroll horizontal, exactamente un `h1` y los dos links de acción con 44px de alto o más.
5. **WHEN** la landing se muestra a 1280px de ancho **THE SYSTEM SHALL** mantener `<main>` en 480px de ancho o menos.
6. **WHEN** se ejecutan `npm run lint` y `npm run build` **THE SYSTEM SHALL** salir con 0 en ambos.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                            # expect: exit 0
npm run build                           # expect: exit 0
npm run test:e2e -- e2e/shell.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 02: shell-theme-i18n (E1-T2)"   # lo ejecuta el equipo, no el agente
git tag step-02-shell-theme-i18n   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-02-shell-theme-i18n   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 03 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-02-shell-theme-i18n
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E1-T3` — Esquema completo, seeds de catálogo y health con base

**Depends on:** `E1-T1` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen el esquema completo de Postgres por migración Knex, el catálogo sembrado (idiomas, intereses, avatares) en una base UTF8, la base de tests preparada por script y un health que comprueba la base. Todo el contenido es literal (migración, seed, `db.js`, cambio de health y test). Postgres tiene que estar corriendo antes del Verify, con la base en UTF8: `npm run db:up` con Docker o un Postgres nativo con el usuario `tandem`/`tandem` (CREATEDB) en `localhost:5432` creado con el SQL de §10. No uses `knex migrate:make`: la migración se llama `001_schema.js`, escrita a mano.

**Files**
- `db/migrations/001_schema.js`
- `db/seeds/01_catalog.js`
- `server/db.js`
- `server/app.js`
- `server/test/db.test.js`

**Implementación**

Primera capa de datos. Todo el contenido de este paso es literal.

**0. Postgres corriendo** (prerrequisito, no es parte del Verify): `npm run db:up` con Docker (usa
`docker-compose.yml` del `workspace/`, espera al healthcheck). Sin Docker: un Postgres nativo en
`localhost:5432` con el rol `tandem` / clave `tandem` con permiso `CREATEDB` y la base `tandem`
creada con `ENCODING 'UTF8'` (ver §10, "Postgres sin Docker"; en Windows el default del clúster
suele ser WIN1252 y el seed falla con los emojis). `knexfile.js` y `scripts/db-test-prepare.js`
cargan `.env` solos; `db-test-prepare.js` crea `tandem_test` siempre en UTF8.

**1. `db/migrations/001_schema.js`** — contenido literal (idéntico a §4 *Schema* del blueprint):

```js
// db/migrations/001_schema.js — esquema completo de Tandem Match (escrito a mano, no generado)
const UP = `
CREATE TABLE languages (
  code varchar(5) PRIMARY KEY,
  name_es text NOT NULL,
  name_en text NOT NULL,
  flag text NOT NULL
);

CREATE TABLE interests (
  id serial PRIMARY KEY,
  key text NOT NULL UNIQUE,
  name_es text NOT NULL,
  name_en text NOT NULL,
  emoji text NOT NULL
);

CREATE TABLE avatar_presets (
  key text PRIMARY KEY,
  label_es text NOT NULL,
  label_en text NOT NULL,
  sort_order integer NOT NULL
);

CREATE TABLE users (
  id bigserial PRIMARY KEY,
  email text NOT NULL,
  password_hash text NOT NULL,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 40),
  birth_date date NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'plus')),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'hidden', 'suspended', 'deleted')),
  email_verified_at timestamptz,
  native_language varchar(5) REFERENCES languages(code),
  learning_language varchar(5) REFERENCES languages(code),
  level text CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  bio text CHECK (char_length(bio) <= 160),
  avatar_preset text REFERENCES avatar_presets(key),
  avatar_path text,
  timezone text NOT NULL DEFAULT 'UTC',
  theme text NOT NULL DEFAULT 'system' CHECK (theme IN ('system', 'light', 'dark')),
  ui_language varchar(5) NOT NULL DEFAULT 'es' CHECK (ui_language IN ('es', 'en')),
  onboarding_completed_at timestamptz,
  placement_completed_at timestamptz,
  last_active_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_languages_differ CHECK (
    native_language IS NULL OR learning_language IS NULL OR native_language <> learning_language
  )
);
CREATE UNIQUE INDEX users_email_lower_idx ON users (lower(email));

CREATE TABLE user_interests (
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  interest_id integer NOT NULL REFERENCES interests(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, interest_id)
);
CREATE INDEX user_interests_interest_idx ON user_interests (interest_id);

CREATE TABLE auth_tokens (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('verify_email', 'reset_password')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "session" (
  "sid" varchar NOT NULL COLLATE "default",
  "sess" json NOT NULL,
  "expire" timestamp(6) NOT NULL,
  CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);
CREATE INDEX "IDX_session_expire" ON "session" ("expire");

CREATE TABLE placement_questions (
  id serial PRIMARY KEY,
  key text NOT NULL UNIQUE,
  language varchar(5) NOT NULL REFERENCES languages(code),
  difficulty integer NOT NULL CHECK (difficulty BETWEEN 1 AND 10),
  prompt text NOT NULL,
  options jsonb NOT NULL,
  correct_index integer NOT NULL CHECK (correct_index BETWEEN 0 AND 3),
  UNIQUE (language, difficulty)
);

CREATE TABLE placement_attempts (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  language varchar(5) NOT NULL REFERENCES languages(code),
  score integer NOT NULL CHECK (score BETWEEN 0 AND 10),
  level text NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE topic_questions (
  id serial PRIMARY KEY,
  key text NOT NULL UNIQUE,
  language varchar(5) NOT NULL REFERENCES languages(code),
  interest_id integer NOT NULL REFERENCES interests(id),
  level text NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  text text NOT NULL
);
CREATE INDEX topic_questions_lookup_idx ON topic_questions (language, level, interest_id);

CREATE TABLE likes (
  from_user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('like', 'pass')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (from_user_id, to_user_id),
  CHECK (from_user_id <> to_user_id)
);
CREATE INDEX likes_to_idx ON likes (to_user_id);

CREATE TABLE matches (
  id bigserial PRIMARY KEY,
  user_a_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  unmatched_at timestamptz,
  CHECK (user_a_id < user_b_id),
  UNIQUE (user_a_id, user_b_id)
);
CREATE INDEX matches_b_idx ON matches (user_b_id);

CREATE TABLE blocks (
  blocker_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
CREATE INDEX blocks_blocked_idx ON blocks (blocked_id);

CREATE TABLE reports (
  id bigserial PRIMARY KEY,
  reporter_id bigint NOT NULL REFERENCES users(id),
  reported_id bigint NOT NULL REFERENCES users(id),
  reason text NOT NULL
    CHECK (reason IN ('spam', 'harassment', 'inappropriate', 'underage', 'other')),
  details text CHECK (char_length(details) <= 500),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  resolution text CHECK (resolution IN ('restored', 'suspended')),
  resolved_by bigint REFERENCES users(id),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (reporter_id <> reported_id)
);
CREATE INDEX reports_status_idx ON reports (status, created_at);

CREATE TABLE tandem_sessions (
  id bigserial PRIMARY KEY,
  match_id bigint NOT NULL REFERENCES matches(id),
  inviter_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invitee_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  first_language varchar(5) NOT NULL REFERENCES languages(code),
  second_language varchar(5) NOT NULL REFERENCES languages(code),
  started_at timestamptz NOT NULL,
  phase_switch_at timestamptz NOT NULL,
  scheduled_end_at timestamptz NOT NULL,
  extended boolean NOT NULL DEFAULT false,
  ended_at timestamptz,
  end_reason text CHECK (end_reason IN ('completed', 'left', 'partner_disconnected')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tandem_sessions_match_idx ON tandem_sessions (match_id, started_at);

CREATE TABLE session_messages (
  id bigserial PRIMARY KEY,
  session_id bigint NOT NULL REFERENCES tandem_sessions(id) ON DELETE CASCADE,
  sender_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('text', 'voice')),
  body text CHECK (char_length(body) BETWEEN 1 AND 1000),
  audio_path text,
  audio_mime text,
  audio_duration_ms integer CHECK (audio_duration_ms BETWEEN 1 AND 60000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((kind = 'text' AND body IS NOT NULL) OR (kind = 'voice' AND audio_path IS NOT NULL))
);
CREATE INDEX session_messages_session_idx ON session_messages (session_id, created_at);

CREATE TABLE session_suggestions (
  id bigserial PRIMARY KEY,
  session_id bigint NOT NULL REFERENCES tandem_sessions(id) ON DELETE CASCADE,
  match_id bigint NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  question_id integer NOT NULL REFERENCES topic_questions(id),
  helper_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX session_suggestions_match_idx ON session_suggestions (match_id, question_id);

CREATE TABLE flashcards (
  id serial PRIMARY KEY,
  key text NOT NULL UNIQUE,
  language varchar(5) NOT NULL REFERENCES languages(code),
  word text NOT NULL,
  translation text NOT NULL,
  example text NOT NULL,
  level text NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced'))
);
CREATE INDEX flashcards_language_idx ON flashcards (language, level, id);

CREATE TABLE flashcard_states (
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id integer NOT NULL REFERENCES flashcards(id) ON DELETE CASCADE,
  ease double precision NOT NULL DEFAULT 2.5,
  interval_days integer NOT NULL DEFAULT 0,
  repetitions integer NOT NULL DEFAULT 0,
  due_at timestamptz NOT NULL,
  introduced_at timestamptz NOT NULL DEFAULT now(),
  last_reviewed_at timestamptz,
  PRIMARY KEY (user_id, card_id)
);
CREATE INDEX flashcard_states_due_idx ON flashcard_states (user_id, due_at);

CREATE TABLE flashcard_reviews (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id integer NOT NULL REFERENCES flashcards(id) ON DELETE CASCADE,
  grade text NOT NULL CHECK (grade IN ('again', 'hard', 'good', 'easy')),
  reviewed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX flashcard_reviews_user_idx ON flashcard_reviews (user_id, reviewed_at);

CREATE TABLE ai_sessions (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  local_day date NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  end_reason text CHECK (end_reason IN ('user', 'time_limit', 'message_limit')),
  user_message_count integer NOT NULL DEFAULT 0,
  input_tokens integer NOT NULL DEFAULT 0,
  output_tokens integer NOT NULL DEFAULT 0
);
CREATE INDEX ai_sessions_user_day_idx ON ai_sessions (user_id, local_day);
CREATE INDEX ai_sessions_started_idx ON ai_sessions (started_at);

CREATE TABLE ai_messages (
  id bigserial PRIMARY KEY,
  ai_session_id bigint NOT NULL REFERENCES ai_sessions(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  input_tokens integer,
  output_tokens integer,
  stop_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_messages_session_idx ON ai_messages (ai_session_id, id);

CREATE TABLE achievements (
  key text PRIMARY KEY,
  name_es text NOT NULL,
  name_en text NOT NULL,
  description_es text NOT NULL,
  description_en text NOT NULL,
  icon text NOT NULL,
  sort_order integer NOT NULL
);

CREATE TABLE user_achievements (
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_key text NOT NULL REFERENCES achievements(key),
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_key)
);

CREATE TABLE activity_days (
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day date NOT NULL,
  reason text NOT NULL CHECK (reason IN ('peer_session', 'ai_session', 'flashcards')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);
`;

const DOWN = `
DROP TABLE IF EXISTS activity_days, user_achievements, achievements, ai_messages, ai_sessions,
  flashcard_reviews, flashcard_states, flashcards, session_suggestions, session_messages,
  tandem_sessions, reports, blocks, matches, likes, topic_questions, placement_attempts,
  placement_questions, "session", auth_tokens, user_interests, users, avatar_presets, interests,
  languages CASCADE;
`;

export async function up(knex) {
  await knex.raw(UP);
}

export async function down(knex) {
  await knex.raw(DOWN);
}
```

**2. `db/seeds/01_catalog.js`**

```js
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
  { key: "fox", label_es: "Zorro", label_en: "Fox", sort_order: 1 },
  { key: "owl", label_es: "Búho", label_en: "Owl", sort_order: 2 },
  { key: "cat", label_es: "Gato", label_en: "Cat", sort_order: 3 },
  { key: "dog", label_es: "Perro", label_en: "Dog", sort_order: 4 },
  { key: "panda", label_es: "Panda", label_en: "Panda", sort_order: 5 },
  { key: "koala", label_es: "Koala", label_en: "Koala", sort_order: 6 },
  { key: "penguin", label_es: "Pingüino", label_en: "Penguin", sort_order: 7 },
  { key: "rabbit", label_es: "Conejo", label_en: "Rabbit", sort_order: 8 },
  { key: "bear", label_es: "Oso", label_en: "Bear", sort_order: 9 },
  { key: "tiger", label_es: "Tigre", label_en: "Tiger", sort_order: 10 },
  { key: "frog", label_es: "Rana", label_en: "Frog", sort_order: 11 },
  { key: "whale", label_es: "Ballena", label_en: "Whale", sort_order: 12 },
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
```

**3. `server/db.js`**

```js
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
```

**4. `server/app.js`** — agregá `import { db } from "./db.js";` y reemplazá el handler de health por:

```js
  app.get("/api/health", async (_req, res) => {
    try {
      await db.raw("select 1");
      res.json({ data: { ok: true, db: "up" } });
    } catch {
      res.status(503).json({ error: { code: "DB_UNAVAILABLE", message: "La base no responde" } });
    }
  });
```

**5. `server/test/db.test.js`**

```js
import request from "supertest";
import { describe, expect, it } from "vitest";
import { seed } from "../../db/seeds/01_catalog.js";
import { createApp } from "../app.js";
import { db } from "../db.js";

// Cada tabla que crea db/migrations/001_schema.js.
const TABLES = [
  "languages",
  "interests",
  "avatar_presets",
  "users",
  "user_interests",
  "auth_tokens",
  "session",
  "placement_questions",
  "placement_attempts",
  "topic_questions",
  "likes",
  "matches",
  "blocks",
  "reports",
  "tandem_sessions",
  "session_messages",
  "session_suggestions",
  "flashcards",
  "flashcard_states",
  "flashcard_reviews",
  "ai_sessions",
  "ai_messages",
  "achievements",
  "user_achievements",
  "activity_days",
];

describe("esquema y catálogo", () => {
  it("existe cada tabla del esquema 001", async () => {
    for (const table of TABLES) {
      expect(await db.schema.hasTable(table), table).toBe(true);
    }
  });

  it("el seed de catálogo es idempotente", async () => {
    await seed(db);
    await seed(db);
    const languages = await db("languages").orderBy("code").pluck("code");
    expect(languages).toEqual(["en", "es"]);
    const interests = await db("interests").select("name_es", "name_en");
    expect(interests).toHaveLength(12);
    for (const row of interests) {
      expect(row.name_es.length).toBeGreaterThan(0);
      expect(row.name_en.length).toBeGreaterThan(0);
    }
    const avatars = await db("avatar_presets").pluck("key");
    expect(avatars).toHaveLength(12);
  });

  it("la base de test usa codificación UTF8", async () => {
    const sql =
      "select pg_encoding_to_char(encoding) as enc from pg_database where datname = current_database()";
    const result = await db.raw(sql);
    expect(result.rows[0].enc, "recreá la base con ENCODING 'UTF8' (blueprint §10)").toBe("UTF8");
  });

  it("rechaza un usuario con el mismo idioma nativo y de aprendizaje", async () => {
    const row = {
      email: `same-lang-${Date.now()}@example.test`,
      password_hash: "x",
      display_name: "Prueba",
      birth_date: "1990-01-01",
      native_language: "es",
      learning_language: "es",
    };
    await expect(db("users").insert(row)).rejects.toThrow(/users_languages_differ/);
  });

  it("health informa la base arriba", async () => {
    const res = await request(createApp()).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ ok: true, db: "up" });
  });
});
```

`npm run format` y después el Verify. El Verify corre `db:migrate`/`db:rollback` contra la base de
desarrollo (`DATABASE_URL`) y los tests contra `tandem_test` (`DATABASE_URL_TEST`), que
`npm run db:test:prepare` crea si falta.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** `npm run db:migrate`, `npm run db:rollback` y de nuevo `npm run db:migrate` se ejecutan contra la base de `DATABASE_URL` **THE SYSTEM SHALL** salir con 0 en los tres comandos.
2. **WHEN** corre `server/test/db.test.js` **THE SYSTEM SHALL** encontrar en la base de test cada tabla que crea `db/migrations/001_schema.js`, una por una, y rechazar un usuario con el mismo idioma nativo y de aprendizaje por la restricción `users_languages_differ`.
3. **WHEN** el seed de catálogo corre dos veces **THE SYSTEM SHALL** dejar exactamente los idiomas `es` y `en`, 12 intereses y 12 avatares, con nombres en español e inglés no vacíos.
4. **WHEN** la base usada no tiene codificación `UTF8` **THE SYSTEM SHALL** abortar el seed de catálogo con un mensaje que nombra la codificación encontrada y pide recrearla con `ENCODING 'UTF8'`, y `server/test/db.test.js` SHALL fallar en el caso que comprueba `pg_encoding_to_char(encoding) = 'UTF8'`.
5. **WHEN** `npm run db:test:prepare` se ejecuta dos veces seguidas **THE SYSTEM SHALL** salir con 0 ambas veces, creando la base `tandem_test` en UTF8 sólo si falta y sin usar `psql`.
6. **WHEN** `GET /api/health` corre con la base disponible **THE SYSTEM SHALL** responder 200 con `data` igual a `{ ok: true, db: "up" }`, y `npm run smoke` SHALL salir con 0.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run db:migrate                   # expect: exit 0
npm run db:rollback                  # expect: exit 0 (borra todas las tablas)
npm run db:migrate                   # expect: exit 0
npm run db:seed                      # expect: exit 0 (en una base WIN1252 falla con el mensaje de codificación: recreala según §10)
npm run db:seed                      # expect: exit 0 (segunda corrida: idempotente)
npm run db:test:prepare              # expect: exit 0 (crea tandem_test en UTF8 si falta, migra, siembra, limpia)
npm run db:test:prepare              # expect: exit 0 (segunda corrida)
npm test -- server/test/db.test.js   # expect: exit 0, 0 failed
npm test                             # expect: exit 0, 0 failed (incluye health.test.js del paso 1)
npm run lint                         # expect: exit 0
npm run build && npm run smoke       # expect: exit 0, imprime "smoke: OK"
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 03: database (E1-T3)"   # lo ejecuta el equipo, no el agente
git tag step-03-database   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-03-database   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 04 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-03-database
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E1-T4` — Errores, validación, CSRF, mailer y sesiones

**Depends on:** `E1-T3` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen los errores tipados, la validación zod, la guarda anti-CSRF, el mailer con transporte de archivo y el middleware de sesión en Postgres montado en la app. El pool de sesiones es uno solo a nivel de módulo y se registra en `globalThis.tandemClosers` para que Vitest no quede colgado. El mailer en modo `file` escribe su propio JSON: no uses nodemailer ahí.

**Files**
- `server/lib/http.js`
- `server/lib/mailer.js`
- `server/auth/session.js`
- `server/app.js`
- `server/test/foundation.test.js`

**Implementación**

Base del servidor para autenticación: errores tipados, validación, guarda anti-CSRF, mailer y
middleware de sesión en Postgres. Las rutas de auth llegan en el paso 5.

1. **`server/lib/http.js`**
   - `export class AppError extends Error { constructor(status, code, message, details) }` (guarda
     `status`, `code`, `details`).
   - `export function validate(schema, input)`: `schema.safeParse(input)`; si falla lanza
     `new AppError(422, "VALIDATION_ERROR", "Datos inválidos", z.flattenError(result.error).fieldErrors)`;
     si no, devuelve `result.data`.
   - `export function requireClientHeader(req, _res, next)`: para métodos distintos de
     `GET`/`HEAD`/`OPTIONS` con `req.path` que empieza con `/api`, exige
     `req.get("X-Tandem-Client") === "1"`; si no, `next(new AppError(403, "CSRF_HEADER_MISSING",
     "Falta el header X-Tandem-Client"))`.
2. **`server/lib/mailer.js`** — `export async function sendMail({ to, subject, text, html })`.
   - `config.mail.transport === "file"`: `mkdir(config.mail.dir, { recursive: true })` y escribe
     `<Date.now()>-<contador de 6 dígitos con padStart>-<randomUUID()>.json` con
     `{ to, subject, text, html, sentAt: new Date().toISOString() }` (formato de §5). No usa nodemailer.
   - `"smtp"`: transporte creado una vez con
     `nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } })` y
     `sendMail({ from: config.mail.from, to, subject, text, html })`. Sólo `createTransport` y
     `sendMail` (los cambios de la major 10 de nodemailer no se leyeron; no uses otras APIs).
3. **`server/auth/session.js`** — `export function createSessionMiddleware()`:
   - Si falta `config.sessionSecret` lanza `Error("Falta SESSION_SECRET en .env")`.
   - Un único `pg.Pool({ connectionString: config.databaseUrl, max: 5 })` a nivel de módulo
     (creado la primera vez), registrado en `globalThis.tandemClosers` junto con `store.close()`.
   - `const PgStore = connectPgSimple(session)`; `new PgStore({ pool, tableName: "session",
     createTableIfMissing: false, pruneSessionInterval: config.isTest ? false : 900 })`.
   - `session({ name: "tandem.sid", secret, store, resave: false, saveUninitialized: false,
     rolling: true, cookie: { httpOnly: true, sameSite: "lax", secure: config.isProduction,
     maxAge: config.sessionCookieMaxAgeMs } })`.
4. **`server/app.js`** — `export function createApp(deps = {})`: en producción
   `app.set("trust proxy", 1)`; después de `express.json`: `const sessionMiddleware =
   createSessionMiddleware(); app.locals.sessionMiddleware = sessionMiddleware;
   app.use(sessionMiddleware); app.use(requireClientHeader);`. El manejador de errores del paso 1 ya
   lee `status`/`code`/`details`, así que `AppError` funciona sin cambios en él.
5. **`server/test/foundation.test.js`**: `POST /api/lo-que-sea` sin header → 403
   `CSRF_HEADER_MISSING`; con header → 404 `NOT_FOUND` en JSON; `validate(z.object({ a:
   z.string() }), {})` lanza un `AppError` con `status` 422, `code` `VALIDATION_ERROR` y `details.a`;
   `sendMail({ to: "x@example.test", subject: "s", text: "t", html: "<p>h</p>" })` deja en
   `MAIL_DIR` (`tmp/mail-test`) un `.json` nuevo cuyas claves ordenadas son
   `["html", "sentAt", "subject", "text", "to"]`; `typeof createApp().locals.sessionMiddleware`
   es `"function"`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** una request `POST` a `/api` llega sin `X-Tandem-Client: 1` **THE SYSTEM SHALL** responder 403 con `error.code` `"CSRF_HEADER_MISSING"`, y con el header a una ruta inexistente SHALL responder 404 `"NOT_FOUND"` en JSON.
2. **WHEN** `validate(schema, input)` recibe datos inválidos **THE SYSTEM SHALL** lanzar un `AppError` con `status` 422, `code` `"VALIDATION_ERROR"` y `details` con los errores por campo.
3. **WHEN** `sendMail` corre con `MAIL_TRANSPORT=file` **THE SYSTEM SHALL** escribir en `MAIL_DIR` un archivo `.json` con exactamente las claves `to`, `subject`, `text`, `html` y `sentAt`.
4. **WHEN** se construye `createApp()` **THE SYSTEM SHALL** exponer `app.locals.sessionMiddleware` como función, y `npm test` completo SHALL seguir saliendo con 0.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                 # expect: exit 0
npm run db:test:prepare                      # expect: exit 0
npm test -- server/test/foundation.test.js   # expect: exit 0, 0 failed
npm test                                     # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 04: server-foundation (E1-T4)"   # lo ejecuta el equipo, no el agente
git tag step-04-server-foundation   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-04-server-foundation   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 05 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-04-server-foundation
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E1-T5` — API de registro 18+, login, verificación y reset

**Depends on:** `E1-T4` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen las rutas de autenticación: registro con edad mínima, login/logout con sesiones en Postgres, verificación de email, recuperación de contraseña y límite de intentos. Los helpers de test (`server/test/helpers.js`) ya existen y fijan el contrato: login en `POST /api/auth/login`, header `X-Tandem-Client: 1`, mails JSON en `MAIL_DIR`. El limitador se crea dentro de `createAuthRouter` para que cada `createApp` tenga su propio contador.

**Files**
- `server/auth/tokens.js`
- `server/auth/guards.js`
- `server/auth/routes.js`
- `server/app.js`
- `server/test/auth.test.js`

**Implementación**

Rutas de autenticación completas sobre la base del paso 4. `server/test/helpers.js` (del
`workspace/`) fija el contrato: login en `POST /api/auth/login`, header `X-Tandem-Client: 1`, mails
JSON en `MAIL_DIR`.

1. **`server/auth/tokens.js`**
   - `createToken(userId, kind)`: `randomBytes(32).toString("base64url")`, guarda `sha256(token)` en
     hex en `auth_tokens` con `expires_at = now + config.tokens.verifyEmailTtlSec` (`verify_email`) o
     `config.tokens.resetPasswordTtlSec` (`reset_password`). Devuelve el token en claro.
   - `consumeToken(raw, kind)`: una sola sentencia `update auth_tokens set used_at = now() where
     token_hash = ? and kind = ? and used_at is null and expires_at > now() returning user_id` →
     `userId` o `null` (atómica: no hay doble uso).
2. **`server/auth/guards.js`**
   - `loadUser`: si `req.session.userId`, carga el usuario; si no existe o está `suspended`/`deleted`
     destruye la sesión y deja `req.user = null`. Actualiza `last_active_at` si pasó más de
     `config.lastActiveThrottleMs`.
   - `requireAuth` (401 `UNAUTHENTICATED`), `requireVerified` (403 `EMAIL_NOT_VERIFIED`),
     `requireOnboarded` (403 `ONBOARDING_REQUIRED` si falta `onboarding_completed_at`),
     `requirePlaced` (403 `PLACEMENT_REQUIRED` si falta `placement_completed_at`), `requireAdmin`
     (403 `FORBIDDEN`). Cada guarda incluye las anteriores que necesita.
   - `serializeUser(row, interestIds)` (forma de §5: `id, email, displayName, emailVerified, role,
     plan, status, onboardingCompleted, placementCompleted, nativeLanguage, learningLanguage, level,
     theme, uiLanguage, timezone, avatarPreset, hasPhoto, bio, interestIds`) y
     `serializePublicUser(row)` (sin email ni datos de cuenta).
3. **`server/auth/routes.js`** — `export function createAuthRouter(deps)` con las 8 rutas de
   `/api/auth` de §5:
   - Limitador `rateLimit({ windowMs: config.authRateLimitWindowMs, limit: deps.authRateLimitMax ??
     config.authRateLimitMax, standardHeaders: "draft-8", legacyHeaders: false, handler: (_req,
     _res, next) => next(new AppError(429, "RATE_LIMITED", "Demasiados intentos. Probá en unos
     minutos.")) })` creado **dentro** de `createAuthRouter` y aplicado a register, login,
     resend-verification, forgot-password y reset-password.
   - Edad: años cumplidos entre `birthDate` y la fecha UTC de hoy; `< 18` → 422 `UNDERAGE`.
   - `bcrypt.hash(password, config.bcryptCost)` con `import bcrypt from "bcryptjs"`.
   - Links: `${config.appUrl}/verificar?token=${token}` y `${config.appUrl}/restablecer?token=${token}`.
   - Login y registro llaman `req.session.regenerate` (promisificado) antes de guardar `userId`.
   - Reset exitoso: actualiza el hash, consume el token y borra todas las sesiones del usuario con
     `db.raw("delete from \"session\" where sess->>'userId' = ?", [String(userId)])`.
   - `forgot-password` responde 202 siempre; sólo manda mail si el email existe y no está borrado.
4. **`server/app.js`** — después de `requireClientHeader`: `app.use(loadUser);
   app.use("/api/auth", createAuthRouter(deps));` (antes del 404 de `/api`).
5. **`server/test/auth.test.js`** — `resetUserData()` en `beforeAll` y un caso por criterio:
   registro adulto (201, `users.password_hash` empieza con `$2`, mail con `token=` vía
   `readLatestMail`), menor (422 `UNDERAGE`, 0 filas con ese email), email repetido en mayúsculas
   (409 `EMAIL_TAKEN`), token reusado y vencido (forzá `expires_at` al pasado) → 400
   `TOKEN_INVALID`, login → cookie `tandem.sid` con `HttpOnly` + fila en `session` + logout → `/me`
   401, reset (clave vieja 401, otra sesión del mismo usuario → `/me` 401),
   `createApp({ authRateLimitMax: 3 })` → el 4.º login 429 `RATE_LIMITED`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** `POST /api/auth/register` recibe un cuerpo válido de una persona de 18 años o más **THE SYSTEM SHALL** responder 201, guardar un hash bcrypt (nunca la contraseña en claro) y escribir un mail en `MAIL_DIR` con un enlace que contiene `token=`.
2. **WHEN** `POST /api/auth/register` recibe un `birthDate` de menos de 18 años **THE SYSTEM SHALL** responder 422 con `error.code` `"UNDERAGE"` y no insertar ninguna fila en `users`.
3. **WHEN** un token de verificación o de reset se usa por segunda vez o después de `expires_at` **THE SYSTEM SHALL** responder 400 con `error.code` `"TOKEN_INVALID"`.
4. **WHEN** el login es correcto **THE SYSTEM SHALL** poner la cookie HttpOnly `tandem.sid` respaldada por una fila de la tabla `session`, y tras `POST /api/auth/logout` SHALL responder 401 a `GET /api/auth/me`.
5. **WHEN** se completa un reset de contraseña **THE SYSTEM SHALL** rechazar la contraseña anterior con 401 e invalidar todas las demás sesiones de ese usuario.
6. **WHEN** se supera `AUTH_RATE_LIMIT_MAX` intentos de auth desde una IP en 15 minutos **THE SYSTEM SHALL** responder 429 con `error.code` `"RATE_LIMITED"`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                           # expect: exit 0
npm run db:test:prepare                # expect: exit 0
npm test -- server/test/auth.test.js   # expect: exit 0, 0 failed
npm test                               # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 05: auth-api (E1-T5)"   # lo ejecuta el equipo, no el agente
git tag step-05-auth-api   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-05-auth-api   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 06 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-05-auth-api
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E1-T6` — Cliente HTTP del SPA y página de login

**Depends on:** `E1-T5`, `E1-T2` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen el cliente HTTP del SPA (envoltorio `{ data }`, header anti-CSRF, errores tipados, hook `useMe`) probado sin navegador y la página de login. `createApi(fetchImpl)` recibe el `fetch` por parámetro para poder probarlo en Node sin navegador. El flujo de login de punta a punta lo prueba el spec E2E del paso 7.

**Files**
- `client/src/lib/api.js`
- `client/test/api.test.js`
- `client/src/pages/auth/LoginPage.jsx`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Cliente HTTP del SPA (probado sin navegador) y la página de login.

1. **`client/src/lib/api.js`**
   - `export class ApiError extends Error { constructor(code, status, message, details) }`.
   - `export function createApi(fetchImpl = (...args) => globalThis.fetch(...args))` → `{ get(path),
     post(path, body), patch(path, body), del(path, body) }`: `credentials: "same-origin"`; en todo
     método distinto de GET manda `X-Tandem-Client: 1` y, si hay body, `Content-Type:
     application/json`; respuesta 204 → `null`; respuesta ok → `json.data`; si no, lanza
     `ApiError(json.error.code, res.status, json.error.message, json.error.details)` (sin JSON →
     `ApiError("INTERNAL", res.status)`).
   - `export const api = createApi();`
   - `export function useMe()`: `useQuery({ queryKey: ["me"], queryFn: … GET /api/auth/me …,
     retry: false })` que devuelve `null` ante `ApiError` 401.
2. **`client/test/api.test.js`** (Vitest en Node, sin navegador; `vitest.config.js` ya incluye
   `client/test/**/*.test.js`): con un `fetch` falso (`vi.fn(async () => new
   Response(JSON.stringify({ data: { ok: 1 } }), { status: 200 }))`): `createApi(fake).post("/api/x",
   { a: 1 })` manda método `POST`, headers `X-Tandem-Client: 1` y `Content-Type: application/json`,
   body `{"a":1}` y devuelve `{ ok: 1 }`; `get` no manda `X-Tandem-Client`; una respuesta 422
   `{ error: { code: "VALIDATION_ERROR", message: "x", details: { a: ["m"] } } }` lanza `ApiError`
   con ese `code`, `status` 422 y `details`; una respuesta 204 devuelve `null`.
3. **`client/src/pages/auth/LoginPage.jsx`** — `route = { path: "/entrar", layout: "bare", guard:
   "public" }`. `h1` "Entrar"; inputs con `<label>` "Email" (`autocomplete="email"`) y "Contraseña"
   (`type="password"`, `autocomplete="current-password"`, pegar permitido); botón "Entrar"; error
   `INVALID_CREDENTIALS` → "Email o contraseña incorrectos"; `ACCOUNT_SUSPENDED` → "Tu cuenta está
   suspendida"; éxito → `queryClient.invalidateQueries({ queryKey: ["me"] })` y navega a `next`
   (query string) o a `/descubrir`. Links a `/registro` y `/olvide`.
4. **`client/src/i18n/es.json` / `en.json`** — claves `auth.login.*` con esos textos (en: "Log in",
   "Email", "Password", "Wrong email or password", "Your account is suspended").

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** `client/test/api.test.js` llama `post` de `createApi` con un `fetch` falso **THE SYSTEM SHALL** enviar `X-Tandem-Client: 1` y `Content-Type: application/json`, y devolver el contenido de `data`.
2. **WHEN** `get` se llama con el mismo `fetch` falso **THE SYSTEM SHALL** no enviar el header `X-Tandem-Client`.
3. **WHEN** el servidor responde un estado 4xx con `{ error: { code, message, details } }` **THE SYSTEM SHALL** lanzar un `ApiError` con ese `code`, ese `status` y esos `details`, y una respuesta 204 SHALL devolver `null`.
4. **WHEN** se ejecutan `npm run lint` y `npm run build` con `LoginPage.jsx` exportando `route` para `/entrar` **THE SYSTEM SHALL** salir con 0 en ambos.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                          # expect: exit 0
npm test -- client/test/api.test.js   # expect: exit 0, 0 failed
npm run build                         # expect: exit 0
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 06: auth-client-login (E1-T6)"   # lo ejecuta el equipo, no el agente
git tag step-06-auth-client-login   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-06-auth-client-login   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 07 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-06-auth-client-login
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E1-T7` — Guarda de rutas y raíz de tiempo real

**Depends on:** `E1-T6` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen la guarda de rutas por nivel (sesión, verificación, onboarding, test, admin) con pantalla de carga sin layout, y la raíz `RealtimeRoot` que envuelve todos los layouts, probadas de punta a punta con Playwright. Esta es la única edición de `main.jsx` después del paso 2: la composición exacta de `<Route>` está abajo. `RequireAuth` envuelve el layout de `AppShell` (así mientras `useMe()` carga no se dibuja la barra) y además cada ruta `placed`/`admin`. `RealtimeRoot` nace vacío acá y el paso 22 le da contenido sin volver a tocar `main.jsx`.

**Files**
- `client/src/components/RequireAuth.jsx`
- `client/src/components/RealtimeRoot.jsx`
- `client/src/main.jsx`
- `e2e/auth.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Guarda de rutas y raíz de tiempo real (todavía vacía), con el primer spec E2E de autenticación.
`e2e/helpers.js` ya existe (vino con el `workspace/`).

1. **`client/src/components/RequireAuth.jsx`** — `RequireAuth({ guard, children })` con `useMe()`:
   - mientras `useMe()` carga → sólo un indicador centrado a pantalla completa (`<div role="status"
     aria-label="Cargando…">` con un spinner), **sin** la barra ni el layout de `AppShell`;
   - sin usuario → `<Navigate to={"/entrar?next=" + encodeURIComponent(location.pathname +
     location.search)} replace />`;
   - `guard` desde `verified` y sin verificar → `/verifica-tu-email`; desde `onboarded` y sin
     onboarding → `/bienvenida`; `placed` y sin test → `/nivel`; `admin` y rol distinto →
     `/descubrir`; si no, `children`. Orden: `auth` < `verified` < `onboarded` < `placed`; `admin`
     exige `onboarded` + rol `admin`.
2. **`client/src/components/RealtimeRoot.jsx`** — por ahora `export default function
   RealtimeRoot({ children }) { return children; }`. Es el componente que envuelve **todas** las
   rutas (los tres layouts); el paso 22 le da el ciclo de vida del socket y los avisos globales.
3. **`client/src/main.jsx`** — la única edición posterior al paso 2. Composición exacta dentro de
   `<BrowserRouter>`:

```jsx
<RealtimeRoot>
  <Routes>
    {bareRoutes.map((r) => (
      <Route key={r.path} path={r.path} element={withGuard(r)} />
    ))}
    <Route
      element={
        <RequireAuth guard="onboarded">
          <AppShell />
        </RequireAuth>
      }
    >
      {appRoutes.map((r) => (
        <Route key={r.path} path={r.path} element={withGuard(r)} />
      ))}
    </Route>
    <Route path="*" element={<NotFound />} />
  </Routes>
</RealtimeRoot>
```

   con esta función en el mismo archivo (el layout `app` ya garantiza `onboarded`; las rutas `placed`
   y `admin` agregan su guarda adentro):

```jsx
function withGuard(r) {
  const element = <r.Component />;
  if (r.guard === "public" || (r.guard === "onboarded" && r.layout === "app")) {
    return element;
  }
  return <RequireAuth guard={r.guard}>{element}</RequireAuth>;
}
```
 Los
   placeholders de tabs son rutas `app` con `guard: "onboarded"` (`/descubrir`: `"placed"`).
   `RealtimeRoot` queda dentro de `BrowserRouter`, `QueryClientProvider` e `I18nProvider`.
4. **`e2e/auth.spec.js`** (`test.afterAll(closeDb)`):
   - Anónimo en `/descubrir` → URL `/entrar?next=%2Fdescubrir`.
   - `createReadyUser()` y login por la UI en `/entrar` → URL `/descubrir` y
     `getByRole("navigation", { name: "Navegación principal" })` visible.
   - `createReadyUser({ onboarded: false, placed: false })` y login por la UI → URL `/bienvenida`.
   - `createReadyUser({ verified: false, onboarded: false, placed: false })` y login por la UI →
     URL `/verifica-tu-email`.
5. **`client/src/i18n/es.json` / `en.json`** — claves `common.loading` (si faltara) y `auth.guard.*`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un visitante anónimo abre `/descubrir` **THE SYSTEM SHALL** redirigirlo a `/entrar?next=%2Fdescubrir`.
2. **WHEN** un usuario verificado, con onboarding y test inicia sesión en `/entrar` **THE SYSTEM SHALL** llevarlo a `/descubrir` con la navegación "Navegación principal" visible.
3. **WHEN** un usuario verificado sin onboarding inicia sesión en `/entrar` **THE SYSTEM SHALL** llevarlo a `/bienvenida`.
4. **WHEN** un usuario sin verificar inicia sesión en `/entrar` **THE SYSTEM SHALL** llevarlo a `/verifica-tu-email`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                           # expect: exit 0
npm run db:test:prepare                # expect: exit 0
npm run test:e2e -- e2e/auth.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 07: auth-client-register (E1-T7)"   # lo ejecuta el equipo, no el agente
git tag step-07-auth-client-register   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-07-auth-client-register   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 08 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-07-auth-client-register
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E1-T8` — Registro y verificación de email

**Depends on:** `E1-T7` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen la página de registro, la pantalla de "verificá tu email" con reenvío y la que consume el enlace de verificación. El spec lee el token con `latestMailToken` de `e2e/helpers.js` (archivos de `tmp/mail-e2e`). Protegé la llamada de verificación contra el doble efecto de `StrictMode` con un `useRef`.

**Files**
- `client/src/pages/auth/RegisterPage.jsx`
- `client/src/pages/auth/CheckEmailPage.jsx`
- `client/src/pages/auth/VerifyEmailPage.jsx`
- `e2e/verify-email.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Registro y verificación de email en el cliente.

1. **`client/src/pages/auth/RegisterPage.jsx`** — `route = { path: "/registro", layout: "bare",
   guard: "public" }`. `h1` "Crear cuenta"; inputs con label: "Email", "Contraseña" (mínimo 8,
   `autocomplete="new-password"`), "Nombre visible", "Fecha de nacimiento" (`type="date"`); errores
   por campo desde `details`; `UNDERAGE` → "Tenés que ser mayor de 18 años"; `EMAIL_TAKEN` → "Ese
   email ya tiene cuenta"; éxito → invalida `["me"]` y navega a `/verifica-tu-email`.
2. **`client/src/pages/auth/CheckEmailPage.jsx`** — `route = { path: "/verifica-tu-email",
   layout: "bare", guard: "auth" }`. `h1` "Verificá tu email", texto con el email del usuario, botón
   "Reenviar" (`POST /api/auth/resend-verification`) → "Te enviamos un mail nuevo"; `RATE_LIMITED` →
   "Demasiados intentos. Probá en unos minutos."; botón "Cerrar sesión".
3. **`client/src/pages/auth/VerifyEmailPage.jsx`** — `route = { path: "/verificar", layout:
   "bare", guard: "public" }`. Lee `?token=`, llama `POST /api/auth/verify-email` una sola vez (guarda
   con `useRef` contra el doble efecto de StrictMode); éxito → invalida `["me"]` y navega a
   `/bienvenida`; `TOKEN_INVALID` → `h1` "El enlace no es válido o venció" y un link "Entrar".
4. **`e2e/verify-email.spec.js`** (`test.afterAll(closeDb)`): registro con una fecha de hace 17
   años → "Tenés que ser mayor de 18 años" y URL `/registro`; registro con `uniqueEmail()`, clave
   `password-123`, nombre y fecha `1995-05-05` → URL `/verifica-tu-email`; "Reenviar" → "Te enviamos
   un mail nuevo"; `latestMailToken(email)` → `page.goto("/verificar?token=" + token)` → URL
   `/bienvenida` y `users.email_verified_at` no nulo (consulta con `db`); abrir el mismo enlace otra
   vez → "El enlace no es válido o venció".
5. **`client/src/i18n/es.json` / `en.json`** — claves `auth.register.*` y `auth.verify.*`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** alguien se registra desde `/registro` con datos válidos y 18 años o más **THE SYSTEM SHALL** llevarlo a `/verifica-tu-email`.
2. **WHEN** la fecha de nacimiento del registro indica menos de 18 años **THE SYSTEM SHALL** mostrar "Tenés que ser mayor de 18 años" y quedarse en `/registro`.
3. **WHEN** alguien recién registrado abre el enlace `/verificar?token=<token>` de su mail **THE SYSTEM SHALL** fijar su `email_verified_at` y llevarlo a `/bienvenida`.
4. **WHEN** se abre un enlace de verificación ya usado **THE SYSTEM SHALL** mostrar "El enlace no es válido o venció".
5. **WHEN** en `/verifica-tu-email` se pulsa "Reenviar" **THE SYSTEM SHALL** escribir un mail nuevo para esa dirección y mostrar "Te enviamos un mail nuevo".

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                   # expect: exit 0
npm run db:test:prepare                        # expect: exit 0
npm run test:e2e -- e2e/verify-email.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 08: auth-client-verify (E1-T8)"   # lo ejecuta el equipo, no el agente
git tag step-08-auth-client-verify   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-08-auth-client-verify   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 09 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-08-auth-client-verify
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E1-T9` — Pantallas de recuperación de contraseña

**Depends on:** `E1-T8` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen las pantallas para pedir el enlace de recuperación y para elegir una contraseña nueva. La pantalla de `/olvide` muestra el mismo texto exista o no el email: no reveles si la cuenta existe.

**Files**
- `client/src/pages/auth/ForgotPasswordPage.jsx`
- `client/src/pages/auth/ResetPasswordPage.jsx`
- `e2e/password-reset.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Recuperación de contraseña en el cliente.

1. **`client/src/pages/auth/ForgotPasswordPage.jsx`** — `route = { path: "/olvide", layout:
   "bare", guard: "public" }`. `h1` "Recuperar contraseña", input "Email", botón "Enviar enlace" →
   siempre "Si el email existe, te enviamos un enlace" (el servidor responde 202 en ambos casos).
2. **`client/src/pages/auth/ResetPasswordPage.jsx`** — `route = { path: "/restablecer", layout:
   "bare", guard: "public" }`. Lee `?token=`; `h1` "Nueva contraseña", input "Nueva contraseña"
   (mínimo 8, `autocomplete="new-password"`), botón "Guardar" → éxito navega a `/entrar` con el aviso
   "Tu contraseña se actualizó"; `TOKEN_INVALID` → "El enlace no es válido o venció".
3. **`e2e/password-reset.spec.js`** (`test.afterAll(closeDb)`): `createReadyUser()`; en `/olvide`
   pedir el enlace → texto de confirmación; con `nadie@example.test` → el mismo texto;
   `latestMailToken(user.email)` → `/restablecer?token=…` → clave `nueva-clave-456` → URL `/entrar`;
   `loginContext(browser, { ...user, password: "nueva-clave-456" })` no lanza; volver a abrir el mismo
   enlace y enviar → "El enlace no es válido o venció".
4. **`client/src/i18n/es.json` / `en.json`** — claves `auth.reset.*` con esos textos.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** se envía el formulario de `/olvide` con un email, exista o no **THE SYSTEM SHALL** mostrar "Si el email existe, te enviamos un enlace".
2. **WHEN** se abre el enlace de reset del mail y se guarda una contraseña nueva **THE SYSTEM SHALL** llevar a `/entrar` y aceptar el login con la contraseña nueva.
3. **WHEN** se vuelve a usar el mismo enlace de reset **THE SYSTEM SHALL** mostrar "El enlace no es válido o venció".

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                     # expect: exit 0
npm run db:test:prepare                          # expect: exit 0
npm run test:e2e -- e2e/password-reset.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 09: auth-client-reset (E1-T9)"   # lo ejecuta el equipo, no el agente
git tag step-09-auth-client-reset   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-09-auth-client-reset   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 10 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-09-auth-client-reset
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

---

## Epic acceptance

La épica está hecha cuando todas sus tareas están `done` **y**:

1. **WHEN** `npm run build && npm run smoke` corre al final de la épica **THE SYSTEM SHALL** salir con 0 con el health respondiendo `{ ok: true, db: "up" }`.
2. **WHEN** corre `npm run lint && npm run db:test:prepare && npm test` **THE SYSTEM SHALL** salir con 0 con los tests de health, base y autenticación en verde.

```bash
npm run lint && npm run db:test:prepare && npm test
npm run build && npm run smoke
npm run test:e2e
```

Desde la raíz del proyecto. Ambos criterios se deciden con estos comandos.

## Pitfalls

- **Postgres no está corriendo** — el Verify de E1-T3 falla en `db:migrate` con `ECONNREFUSED`; levantalo con `npm run db:up` o el Postgres nativo de §10 antes de seguir — no es un error del código.
- **Comodín de Express 5** — `app.get("*")` ya no es válido; usá `"/{*splat}"` para el fallback del SPA.
- **`react-router-dom`** — no existe en este proyecto: todo se importa de `react-router`.
- **Limitador de auth a nivel de módulo** — comparte contador entre tests y rompe el test de 429; crealo dentro de `createAuthRouter`.

## Before moving on

- [ ] Cada tarea de esta épica está `done` en `tasks.json` — ninguna quedó `in_progress`.
- [ ] Pasaron todos los comandos `verify` de todas las tareas, no sólo el primero.
- [ ] Ningún comando `verify` fue editado ni salteado porque faltaba un archivo.
- [ ] **Cada tarea tiene su tag `checkpoint` en git** (lo creó el equipo) — `git tag -l 'step-*'` los lista (no usa git de escritura; lo corre el equipo).
- [ ] El gate de la épica pasa limpio desde la raíz del proyecto.
- [ ] Cada contrato "Produced" existe con la firma indicada.
- [ ] No se modificó ningún archivo fuera del subárbol.
- [ ] `.env.example` no necesita variables nuevas (todas existen desde el Bootstrap); si agregaste una, está ahí y en §10 del blueprint.
- [ ] El equipo hizo un commit por tarea, cada uno seguido de su tag; el agente no corrió ningún git de escritura.
