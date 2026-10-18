# Tandem Match

App web mobile-first de intercambio de idiomas español↔inglés: match por idiomas complementarios e
intereses, sesiones tándem de 15 minutos en tiempo real, tarjetas SM-2 y tutor IA con límites.

**Regla dura:** nunca ejecutes comandos de git que escriban (add, commit, push, tag, reset,
checkout…) ni `gh`. Al terminar un paso, marcá la tarea en tasks.json, mostrá los comandos sugeridos
al equipo y esperá. Detalle en `.claude/rules/git.md`.

## Comandos

Shell: **bash** siempre (Git Bash en Windows, bash en Linux/macOS). Todo se corre desde la raíz.

| Tarea | Comando |
|---|---|
| Instalar | `npm install` (CI: `npm ci`) |
| Dev (API :3000 + Vite :5173) | `npm run dev` — abrir http://localhost:5173 |
| Build del SPA | `npm run build` → `client/dist/` |
| Arrancar el build | `npm start` → http://localhost:3000 |
| Smoke del punto de entrada | `npm run smoke` |
| Lint + formato (chequeo) | `npm run lint` |
| Formatear y autocorregir | `npm run format` |
| Tests unit/integración | `npm run db:test:prepare && npm test` · un archivo: `npm test -- server/test/auth.test.js` |
| E2E (Playwright, 2 contextos) | `npm run db:test:prepare && npm run test:e2e` · uno: `npm run test:e2e -- e2e/session.spec.js` |
| Postgres local (Docker) | `npm run db:up` · `npm run db:down` |
| Migrar / revertir | `npm run db:migrate` · `npm run db:rollback` |
| Seeds (catálogo + contenido) | `npm run db:seed` (idempotente) |
| Seed de demo (6 usuarios) | `npm run db:seed:demo` (usa `DEMO_PASSWORD`) |
| Promover admin | `npm run admin:promote -- persona@mail.com` |
| Gate completo de CI | `npm run ci` |

**Gate de cada tarea:** `npm run format && npm run lint && npm run db:test:prepare && npm test` en
verde, más los `verify` de la tarea en `blueprints/tandem-match/tasks.json`.

Sin Docker: un Postgres nativo en `localhost:5432`, usuario `tandem` / clave `tandem` con permiso
`CREATEDB` y base `tandem` creada con `ENCODING 'UTF8'` (en Windows el default suele ser WIN1252
y rompe los emojis del seed). `db:test:prepare` crea `tandem_test` en UTF8 (nunca uses `psql`).

El **Bootstrap** de §10 del blueprint (primera corrida y re-corridas) lo ejecuta **una persona del
equipo; el agente nunca lo corre** (usa `git init`/`git config`/`node -e`, fuera del allowlist).

Node se fija en `.nvmrc` (24). Las versiones están en `package-lock.json`: leelas, no las adivines.

## Stack

React 19 + Vite (SPA, JavaScript ESM, sin TypeScript) · React Router (modo declarativo) · TanStack
Query · Tailwind v4 (`@theme` en `client/src/styles.css`) · Express 5 · express-session +
connect-pg-simple · Socket.IO (mismo proceso) · Knex + PostgreSQL · zod · nodemailer · Anthropic
SDK (Claude Haiku 5.5) · Vitest + supertest · Playwright · Biome · Railway.

## Arquitectura

**Camino de un request.** Navegador → `client/src/lib/api.js` (fetch con header
`X-Tandem-Client: 1`) → `server/app.js` (helmet, sesión, guardas) → `server/<dominio>/routes.js`
(valida con zod vía `server/lib/http.js`) → `server/db.js` (knex) → Postgres. Respuesta siempre
`{ data }` o `{ error: { code, message } }`.

**Camino realtime.** `client/src/lib/socket.js` → `server/realtime/io.js` (comparte el middleware
de sesión: `io.engine.use(sessionMiddleware)`) → `presence.js` / `invites.js` / `sessions.js`. La
presencia y las invitaciones viven en memoria: **una sola instancia del servidor**.

**Videollamada.** `client/src/call/useVideoCall.js` (`RTCPeerConnection` nativo, sin librerías) +
`client/src/call/quality.js` (tiers 1080p/720p/480p, único lugar con esos números) → señalización
`call:*` por el mismo Socket.IO → `server/realtime/calls.js`, que sólo reenvía al otro participante de
la sesión activa. ICE desde `GET /api/calls/ice-servers` (`server/calls/ice.js`: TURN de Cloudflare o
STUN). El servidor nunca recibe ni guarda audio o video; sólo metadatos en `video_calls`.

**Eventos de dominio.** Los módulos emiten en `server/lib/events.js` (`match.created`,
`session.ended`, …); `server/progress/` y `server/realtime/io.js` se suscriben. Nunca importes
progreso desde otro dominio.

| Capa | Puede importar | Nunca |
|---|---|---|
| `client/src/**` | otros módulos de `client/src`, paquetes del cliente | nada de `server/`, `db/`, `scripts/` |
| `server/<dominio>/**` | `server/lib`, `server/auth`, `server/db.js`, `server/config.js` | otro `routes.js` |
| `server/realtime/**` | `server/lib`, `server/db.js`, `server/config.js`, servicios de dominio | Express `req`/`res` |
| `server/ai/gateway.js` | `@anthropic-ai/sdk` (único archivo que lo importa) | — |
| `db/**`, `scripts/**` | `knex`, `pg`, `knexfile.js` | `client/` |

| Tema | Única fuente de verdad |
|---|---|
| Variables de entorno y tiempos | `server/config.js` — nadie más lee `process.env` (excepciones: `server/calls/config.js` para la videollamada, `knexfile.js`, `scripts/`, tests) |
| Esquema de base | `db/migrations/` (archivos escritos a mano, prefijo de 3 dígitos) |
| Contenido (preguntas, tarjetas, logros) | `db/content/*.json` + `db/seeds/02_content.js` |
| Tokens de diseño | `client/src/styles.css` |
| Textos de UI | `client/src/i18n/es.json` y `en.json` (mismas claves) |
| Sesión del usuario | `server/auth/guards.js` (`req.user`) |
| Prompt del tutor | `server/ai/prompts/tutor-system.txt` |

## Reglas de código

1. **ESM y JavaScript plano.** Imports relativos con extensión `.js`/`.jsx` explícita
   (`./app.js`). Nada de alias `@/`, nada de barrels `index.js`.
2. **Un componente por archivo, máximo 250 líneas.** Más largo = dividir por responsabilidad.
3. **Validá en el borde.** Todo body, query, param y payload de socket pasa por un esquema zod
   antes de tocar la lógica. Errores con `AppError(status, code, message)` de `server/lib/http.js`.
4. **SQL sólo con bindings** (`knex` o `db.raw(sql, bindings)`). Jamás concatenes input.
5. **Cero números de tiempo sueltos.** Todo tiempo sale de `config.timings`, `config.ai` o
   `config.streaks`. Un `setTimeout(fn, 5000)` en `server/realtime/` rompe un test.
6. **Las transiciones de estado son idempotentes** y se protegen con transacción o lock
   (`pg_advisory_xact_lock`) cuando dos requests pueden competir.
7. **Accesibilidad no negociable:** un `h1` por pantalla, labels en todo input, foco visible,
   objetivos táctiles ≥ 44 px, estados también como texto (no sólo color).
8. **Cada string de UI pasa por `t("clave")`.** Agregá la clave en `es.json` y `en.json` a la vez.
9. **Selectores estables para E2E:** `data-testid` y `data-status` del contrato de UI (blueprint §6).
   Cada página de `client/src/pages/**` exporta `route = { path, layout, guard }`; `main.jsx` las
   registra solo (`import.meta.glob`), no lo edites para agregar una página.
10. **Antes de `npm run lint`, corré `npm run format`.** Biome es el único formateador.

## Sistema de diseño

Tokens en `client/src/styles.css` (claro / oscuro vía `data-theme` en `<html>`). Clases Tailwind:
`bg-bg`, `bg-surface`, `text-text`, `text-text-muted`, `bg-primary-strong text-on-primary`
(botones y burbuja propia), `text-primary`, `bg-accent`, `border-border`, `text-danger`,
`bg-status-available|busy|offline`.

| Rol | Claro | Oscuro |
|---|---|---|
| Fondo | `#F6F7F9` | `#0F1216` |
| Superficie | `#FFFFFF` | `#181C22` |
| Texto | `#1A1D23` | `#E8EAED` |
| Texto secundario | `#5F6673` | `#9AA3AF` |
| Primario (bordes, iconos, foco) | `#0E9384` | `#2BC4B0` |
| Primario fuerte (relleno con texto) | `#0B7A6E` | `#2BC4B0` |
| Sobre primario | `#FFFFFF` | `#0F1216` |
| Acento (like, racha) | `#F26B4F` | `#FF8A70` |
| Borde | `#E3E6EB` | `#2A3038` |
| Error | `#B42318` | `#F87171` |
| Éxito | `#067647` | `#4ADE80` |
| Disponible / Ocupado / Desconectado | `#22C55E` / `#EF4444` / `#9CA3AF` | `#22C55E` / `#F87171` / `#6B7280` |

- **Tipografía:** Plus Jakarta Sans Variable (400/600/700). Títulos 24/32 700, subtítulos 20/28
  600, cuerpo 16/24 400, secundario 14/20 400.
- **Radios:** tarjetas 16 px (`rounded-card`), inputs 12 px (`rounded-input`), botones pill
  (`rounded-full`), avatares círculo.
- **Espaciado:** escala Tailwind (base 4 px). Sin valores arbitrarios `[13px]`.
- **Layout:** mobile-first, contenido `max-w-[480px] mx-auto`, barra inferior fija con 4 tabs.
- **Movimiento:** 150 ms `ease-out` en toques, 200 ms en modales; sólo `transform`/`opacity`;
  `prefers-reduced-motion` lo anula (ya está en `styles.css`).

## Entorno

`.env.example` está commiteado con todas las claves y valores locales; el Bootstrap lo copia a
`.env`. Las que importan:

| Variable | Obligatoria | Usada por |
|---|---|---|
| `DATABASE_URL` / `DATABASE_URL_TEST` | sí (desde el paso 3) | `server/db.js`, `knexfile.js`, `scripts/` |
| `SESSION_SECRET` | sí (desde el paso 4; 32+ chars en producción) | `server/auth/session.js` |
| `MAIL_TRANSPORT` / `MAIL_DIR` / `SMTP_*` | `smtp` sólo en producción | `server/lib/mailer.js` |
| `UPLOAD_DIR` | sí (default `tmp/uploads`) | `server/lib/uploads.js` |
| `ANTHROPIC_API_KEY` / `AI_MODEL` | sólo en producción | `server/ai/gateway.js` |
| `CLOUDFLARE_TURN_KEY_ID` / `CLOUDFLARE_TURN_API_TOKEN` | sólo en producción (vacías → STUN) | `server/calls/ice.js` |
| `VIDEO_INVITE_TTL_SEC` | no (default 30) | `server/calls/config.js` |
| Tiempos `*_SEC`, límites `AI_*`, `STREAK_*` | no (tienen default) | `server/config.js` |

## Reglas por área

Leé el archivo antes de editar esa zona:

| Archivo | Aplica a |
|---|---|
| `.claude/rules/database.md` | `db/**`, `server/db.js`, `knexfile.js`, `scripts/**` |
| `.claude/rules/api.md` | `server/**/*.js` excepto realtime y tests |
| `.claude/rules/realtime.md` | `server/realtime/**`, `client/src/lib/socket.js`, `client/src/pages/session/**` |
| `.claude/rules/frontend.md` | `client/**` |
| `.claude/rules/testing.md` | `server/test/**`, `e2e/**` |
| `.claude/rules/git.md` | siempre: git y GitHub los opera sólo el equipo |

Skills del proyecto: `add-api-route`, `add-content-seed`, `two-context-e2e` (en `.claude/skills/`).

## Orden de construcción

`blueprints/tandem-match/tasks.json` decide la próxima tarea (la primera `pending` con
dependencias `done`); `blueprints/tandem-match/epics/NN-*.md` explica cómo hacerla. Al terminar
cada tarea: marcala `done`, mostrá al equipo el commit y el `git tag step-NN-<slug>` sugeridos (el
valor `checkpoint` de la tarea) y esperá a que una persona diga que sigas. Lo ejecuta el equipo.
Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>`
(sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá.
No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga.

## No negociable

1. `.env`, secretos y `client/dist/` nunca entran al repo (los ignora `.gitignore`; `.env.example` sí).
   Git de escritura y `gh` sólo los corre el equipo, nunca el agente.
2. Nunca edites una migración que ya corrió: agregá `db/migrations/NNN_<nombre>.js` nueva.
3. Nunca importes `@anthropic-ai/sdk` fuera de `server/ai/gateway.js`; los tests nunca llaman a
   la API real (inyectá un cliente falso).
4. Nunca agregues una segunda instancia ni estado realtime fuera de memoria sin Redis (fuera de alcance).
5. La autorización se chequea en el servidor en cada request y cada evento de socket.
6. Nunca marques una tarea como hecha con un gate en rojo ni edites un comando `verify`.
7. Nada de lo listado en "No-objetivos" del blueprint (§1) se construye.
