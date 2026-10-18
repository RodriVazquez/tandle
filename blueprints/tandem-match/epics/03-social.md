# Epic 03: Social

> Existen el descubrimiento con match mutuo y la capa en tiempo real de presencia y amigos.

| | |
|---|---|
| **Epic id** | `03-social` |
| **Tasks** | `E3-T1` … `E3-T2` … `E3-T3` … `E3-T4` … `E3-T5` … `E3-T6` (pasos 17, 18, 19, 20, 21, 22 del blueprint) |
| **Depends on** | `02-perfil` |
| **Unlocks** | `04-sesion-tandem`, `05-seguridad` |
| **Parallel with** | ninguna en la práctica: las épicas siguientes dependen de esta y todas comparten `server/app.js` e i18n |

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
| `likes` | from_user_id, to_user_id, kind (`like`/`pass`) | PK del par dirigido; pass permanente |
| `matches` | user_a_id < user_b_id, unmatched_at | `UNIQUE (user_a_id, user_b_id)` + advisory lock |
| `blocks` | leída para excluir | escrita en `05-seguridad` |
| presencia | sólo en memoria | nunca en Postgres |

## Contracts

**Consumed** — ya existe, no lo reconstruyas:

| From | Interface | Guarantee |
|---|---|---|
| `01-base` | `createApp`, `app.locals.sessionMiddleware`, guardas, `events` | — |
| `02-perfil` | usuarios con onboarding y nivel; `e2e/helpers.js` | — |

**Produced** — las épicas siguientes dependen de estas firmas exactas. Cambiar una las rompe:

| Export | Signature | Used by |
|---|---|---|
| `server/realtime/io.js` → `attachRealtime` | `attachRealtime(httpServer, app) → io`; pone `app.locals.realtime = { io, presence, emitToUser }`; `io.close(cb)` también desuscribe eventos | 04, 05, 06 |
| `server/realtime/presence.js` → `createPresence` | `connect`, `disconnect`, `setManualBusy`, `setInSession`, `setAccountStatus`, `statusOf` | 04, 05 |
| `server/safety/visibility.js` | `isBlockedEitherWay(trx, a, b)`, `isVisibleAccount(row)` | 05 |
| evento `match.created` | `{ matchId, userIds: [low, high] }` | 06 |
| `client/src/lib/socket.js` + `client/src/components/RealtimeRoot.jsx` | `useRealtime()` (conecta/desconecta según `useMe()`), `useSocketEvent(event, handler)`, `serverOffsetMs`; `RealtimeRoot` monta cada `components/overlays/*.jsx` y maneja `match:new` y `friend:removed` globalmente | 04, 06 |

## Conventions that bite in this area

- Presencia, invitaciones y motor de sesión son instancias de `attachRealtime`, nunca estado de módulo.
- Cada evento de socket valida su payload con zod y responde por ack `{ ok, error: { code } }`.
- Los E2E de dos personas usan dos `browser.newContext()` con `baseURL` explícito.
- Los avisos globales son overlays en `client/src/components/overlays/` que monta `RealtimeRoot`; nunca se montan en `AppShell` (las páginas `bare` no lo tienen).

Reglas completas del proyecto: `CLAUDE.md`. Reglas por área: `.claude/rules/*.md`. Ambas están en la raíz del proyecto: el Bootstrap las copió desde el `workspace/` del bundle antes de la primera tarea.

---

## Tasks

En el mismo orden que `tasks.json`. Ese orden es el orden de construcción: trabajá de arriba hacia abajo y no reordenes por prioridad.

### `E3-T1` — API del feed, like/pass y match idempotente

**Depends on:** `E2-T6` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen el feed de candidatos compatibles, like/pass permanente y el match mutuo creado una sola vez aun con likes concurrentes. La consulta del feed es literal (§5); no la reescribas. La idempotencia del match se apoya en `pg_advisory_xact_lock` sobre el par ordenado y en el `UNIQUE (user_a_id, user_b_id)`; el test con `Promise.all` lo prueba.

**Files**
- `server/safety/visibility.js`
- `server/matching/discover.js`
- `server/matching/routes.js`
- `server/app.js`
- `server/test/discover.test.js`

**Implementación**

Feed de descubrimiento, like/pass y match mutuo idempotente.

1. **`server/safety/visibility.js`** — visibilidad compartida (el paso 38 la amplía):
   `isBlockedEitherWay(trx, a, b)` (`select 1 from blocks where (blocker_id = ? and blocked_id = ?)
   or (blocker_id = ? and blocked_id = ?)`) e `isVisibleAccount(row)` (`status === "active"`).
2. **`server/matching/discover.js`**
   - `findCandidates(user)`: la consulta literal de §5 ("GET /api/discover") con
     `db.raw(sql, { me, myNative, myLearning })`; mapea a `{ id, displayName, age, nativeLanguage,
     learningLanguage, level, bio, avatarPreset, hasPhoto, sharedInterestIds }` con la edad en años
     cumplidos (fecha UTC).
   - `likeUser(me, targetId)`: destino inexistente, no `active`, bloqueado en cualquier sentido o
     igual a `me` → 404 `NOT_FOUND`. En `db.transaction`: `select pg_advisory_xact_lock(?, ?)` con
     `[Math.min(a, b), Math.max(a, b)]` → si ya hay fila en `likes` de `me` a `targetId` → 409
     `ALREADY_DECIDED` → inserta `kind = 'like'` → si existe el like inverso, `insert into matches
     ... on conflict (user_a_id, user_b_id) do nothing returning id`; sin fila devuelta, lee el match
     existente. Si se insertó, después del commit emite `EVENTS.MATCH_CREATED` `{ matchId, userIds:
     [low, high] }`. Devuelve `{ matched, matchId }`.
   - `passUser(me, targetId)`: mismas validaciones, inserta `kind = 'pass'` (409 si ya decidió).
3. **`server/matching/routes.js`** — `createMatchingRouter()` con `requirePlaced`:
   `GET /api/discover`, `POST /api/discover/:userId/like` (200 `{ data: { matched, matchId } }`),
   `POST /api/discover/:userId/pass` (204). `:userId` validado como entero positivo.
4. **`server/app.js`** monta el router.
5. **`server/test/discover.test.js`** (`resetUserData()` en `beforeAll`; usuarios con
   `createUser`): con `me` es→en e intereses music/travel/food, incluye a un en→es que comparte
   `music`; excluye a un en→es sin intereses compartidos, a un es→en, a uno no verificado, a uno
   `hidden`, a uno sin test y a uno bloqueado (fila en `blocks` en cualquier sentido); el que comparte
   2 intereses aparece antes que el que comparte 1; tras `pass` no vuelve y `like` da 409
   `ALREADY_DECIDED`; like mutuo secuencial → la segunda respuesta `matched: true` y 1 fila en
   `matches`; likes concurrentes (`Promise.all` de los dos agentes) → exactamente 1 fila; usuario sin
   test → 403 `PLACEMENT_REQUIRED`; un listener de `events` recibe `match.created` una sola vez.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un usuario U pide `GET /api/discover` **THE SYSTEM SHALL** devolver sólo usuarios cuyo idioma nativo es el que U aprende y que aprenden el nativo de U, que comparten al menos un interés, verificados, con test hecho, en estado `active`, sin bloqueo en ningún sentido y sin like/pass/match previo de U.
2. **WHEN** dos candidatos comparten 2 y 1 intereses con U **THE SYSTEM SHALL** listar primero al que comparte 2.
3. **WHEN** U hace pass sobre un candidato **THE SYSTEM SHALL** no volver a mostrarlo nunca, y un like posterior sobre él SHALL responder 409 `"ALREADY_DECIDED"`.
4. **WHEN** A y B se dan like mutuamente **THE SYSTEM SHALL** responder `matched: true` al segundo like, crear exactamente una fila en `matches` y emitir `match.created` una sola vez, también cuando los dos likes se envían a la vez.
5. **WHEN** un usuario sin test de nivel pide `GET /api/discover` **THE SYSTEM SHALL** responder 403 `"PLACEMENT_REQUIRED"`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                               # expect: exit 0
npm run db:test:prepare                    # expect: exit 0
npm test -- server/test/discover.test.js   # expect: exit 0, 0 failed
npm test                                   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 17: discover-api (E3-T1)"   # lo ejecuta el equipo, no el agente
git tag step-17-discover-api   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-17-discover-api   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 18 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-17-discover-api
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E3-T2` — Seed de 6 usuarios demo

**Depends on:** `E3-T1` · **Priority:** p1 — metadato para recortes de alcance, no un orden de ejecución

Existe el seed idempotente de 6 usuarios demo listos para la demo (respaldo de liquidez). El script exporta `seedDemo` para el test y sólo se conecta cuando se ejecuta directo. Upsert por email: correrlo dos veces no duplica nada.

**Files**
- `scripts/seed-demo.js`
- `server/test/seed-demo.test.js`

**Implementación**

Seed de 6 usuarios demo (respaldo de liquidez para la demo).

1. **`scripts/seed-demo.js`** — primera línea `import "dotenv/config";`.
   - `export async function seedDemo(db, password)`: upsert por email (busca con `lower(email)`;
     actualiza o inserta), verificado, onboarding y test hechos, y reemplaza sus intereses. Estos 6
     usuarios exactos:

| email | display_name | nativo → aprende | nivel | intereses | zona horaria | avatar |
|---|---|---|---|---|---|---|
| `demo1@tandem.demo` | Lucía | es → en | beginner | music, travel, food, movies | America/Argentina/Buenos_Aires | fox |
| `demo2@tandem.demo` | Mateo | es → en | intermediate | sports, technology, gaming, music | America/Mexico_City | owl |
| `demo3@tandem.demo` | Valentina | es → en | advanced | books, art, travel, science | Europe/Madrid | cat |
| `demo4@tandem.demo` | Emma | en → es | beginner | music, food, travel, nature | America/New_York | dog |
| `demo5@tandem.demo` | Jack | en → es | intermediate | gaming, technology, sports, movies | Europe/London | panda |
| `demo6@tandem.demo` | Olivia | en → es | advanced | books, art, science, fashion | Australia/Sydney | koala |

     Fechas de nacimiento: `1998-03-14`, `1996-07-02`, `1993-11-21`, `1999-01-30`, `1995-05-17`,
     `1992-09-09` en ese orden. Hash con `bcrypt.hash(password, 10)`.
   - Ejecución directa (`path.resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)`):
     sin `DEMO_PASSWORD` → `console.error("Falta DEMO_PASSWORD en .env")` y `process.exit(1)` sin
     conectarse a la base; si no, knex con la config de `knexfile.js`, `seedDemo`, imprime
     "6 usuarios demo listos" y `destroy()`.
2. **`server/test/seed-demo.test.js`**: `seedDemo(db, "demo-test-pass")` dos veces → exactamente 6
   filas `@tandem.demo`, 3 con `native_language = 'es'` y 3 con `'en'`, todas con
   `email_verified_at`, `onboarding_completed_at` y `placement_completed_at` no nulos;
   `spawnSync(process.execPath, ["scripts/seed-demo.js"], { env: { ...process.env, DEMO_PASSWORD:
   "" }, encoding: "utf8" })` → `status` 1 y `stderr` contiene "Falta DEMO_PASSWORD".

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** `seedDemo(db, password)` de `scripts/seed-demo.js` corre dos veces **THE SYSTEM SHALL** dejar exactamente 6 usuarios `@tandem.demo` verificados, con onboarding y test hechos, 3 nativos de `es` y 3 de `en`.
2. **WHEN** `scripts/seed-demo.js` se ejecuta con `DEMO_PASSWORD` vacía **THE SYSTEM SHALL** salir con código 1 e imprimir "Falta DEMO_PASSWORD" sin conectarse a la base.
3. **WHEN** se ejecuta `npm run db:seed:demo` con el `.env` local **THE SYSTEM SHALL** salir con 0 e imprimir "6 usuarios demo listos".

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                # expect: exit 0
npm run db:test:prepare                     # expect: exit 0
npm test -- server/test/seed-demo.test.js   # expect: exit 0, 0 failed
npm run db:seed:demo                        # expect: exit 0, imprime "6 usuarios demo listos"
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 18: demo-seed (E3-T2)"   # lo ejecuta el equipo, no el agente
git tag step-18-demo-seed   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-18-demo-seed   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 19 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-18-demo-seed
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E3-T3` — Pantalla de descubrimiento y modal de match

**Depends on:** `E3-T1`, `E2-T7` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen la pantalla de descubrimiento con tarjeta, like/pass optimistas y el diálogo de nuevo match. Like y pass son botones (nunca sólo deslizar) de 56px con `aria-label`. `MatchModal.jsx` es un diálogo único: `showMatch(matchId, user)` deduplica por `matchId` y sólo dibuja la instancia dueña (`ownerId`, la primera registrada que sigue montada), así el paso 22 puede montarlo también en `RealtimeRoot` sin duplicarlo ni editar `DiscoverPage`.

**Files**
- `client/src/pages/discover/DiscoverPage.jsx`
- `client/src/components/MatchModal.jsx`
- `e2e/discover.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Pantalla de descubrimiento.

1. **`client/src/pages/discover/DiscoverPage.jsx`** — `route = { path: "/descubrir", layout: "app",
   guard: "placed" }`. `h1` "Descubrir"; tarjeta del primer candidato (`data-testid="candidate"`):
   avatar, "Nombre, edad", banderas nativo → aprende con badge de nivel, intereses (los compartidos
   resaltados), bio. Botones redondos de 56px: "Pasar" (✕, `aria-label="Pasar"`) y "Me gusta" (♥ en
   `bg-accent`, `aria-label="Me gusta"`). Like/pass optimistas (sacan la tarjeta y la reponen si
   falla). Estados: esqueleto, vacío "No hay más personas por ahora. Volvé más tarde o practicá con
   el tutor." con link a `/practicar`, y error con "Reintentar".
2. **`client/src/components/MatchModal.jsx`** — diálogo único de match, con un store mínimo a nivel
   de módulo:
   - `export function showMatch(matchId, user)`: si `matchId` ya se mostró en esta carga de página (un
     `Set` de ids) o es el que está abierto, no hace nada; si no, lo guarda como match actual y avisa a
     los suscriptores.
   - `export default function MatchModal()`: lee el match actual del store (`useSyncExternalStore`) y
     dibuja `role="dialog"` "¡Nuevo match!" con el avatar del otro y el botón "Ver amigos" (a
     `/amigos`); foco atrapado y Escape cierra. **Sólo la instancia dueña dibuja**: cada instancia
     se registra al montarse (con un id propio) en una lista a nivel de módulo y se da de baja al
     desmontarse; el snapshot del store es `{ current, ownerId }`, con `ownerId` = id de la primera
     instancia registrada que sigue montada. Registrar y dar de baja también avisan a los suscriptores,
     así que si la dueña se desmonta con un diálogo abierto, la siguiente instancia registrada pasa a
     ser dueña y lo dibuja. Las demás devuelven `null`: nunca hay dos diálogos aunque `<MatchModal />`
     esté montado en dos lugares.
   - `DiscoverPage` renderiza `<MatchModal />` y llama `showMatch(matchId, user)` cuando el like devuelve
     `matched: true`. Desde el paso 22 también lo renderiza `RealtimeRoot`; ninguna otra pieza abre el
     diálogo de otra forma.
3. **`e2e/discover.spec.js`** (`test.afterAll(closeDb)`): todos los usuarios de este spec tienen
   como **único** interés `nature`, que ningún otro spec usa (así los usuarios que dejan otros specs
   en la base de test nunca aparecen en este feed). A es→en y B en→es listos; A en `/descubrir` ve la tarjeta de B con su nombre y el interés compartido; C (otro
   en→es) → "Pasar" → recarga → C no aparece; A pulsa "Me gusta" en B y B (otro contexto) pulsa "Me
   gusta" en A → B ve el diálogo "¡Nuevo match!"; sin más candidatos se ve "No hay más personas por
   ahora".
4. **`client/src/i18n/es.json` / `en.json`** — claves `discover.*` y `match.*`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un usuario listo abre `/descubrir` con un candidato compatible **THE SYSTEM SHALL** mostrar su tarjeta con nombre, edad, banderas, nivel e intereses compartidos.
2. **WHEN** pulsa "Pasar" **THE SYSTEM SHALL** sacar la tarjeta y no volver a mostrarla tras recargar.
3. **WHEN** A y B se dan "Me gusta" **THE SYSTEM SHALL** mostrar a quien da el segundo like el diálogo "¡Nuevo match!".
4. **WHEN** no quedan candidatos **THE SYSTEM SHALL** mostrar "No hay más personas por ahora".

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                               # expect: exit 0
npm run db:test:prepare                    # expect: exit 0
npm run test:e2e -- e2e/discover.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 19: discover-client (E3-T3)"   # lo ejecuta el equipo, no el agente
git tag step-19-discover-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-19-discover-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 20 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-19-discover-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E3-T4` — Socket.IO con sesión compartida y presencia

**Depends on:** `E3-T1` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen Socket.IO autenticado con la misma sesión HTTP y la presencia en memoria (verde/rojo/gris, multi-pestaña, No disponible), con el aviso de match en vivo. Compartí la sesión con `io.engine.use(app.locals.sessionMiddleware)` y leé `socket.request.session` (receta oficial de Socket.IO). Presencia, invitaciones y motor son instancias creadas por `attachRealtime`, nunca estado de módulo.

**Files**
- `server/realtime/presence.js`
- `server/realtime/io.js`
- `server/index.js`
- `server/test/presence.test.js`

**Implementación**

Socket.IO en el mismo proceso, autenticado con la sesión HTTP, y presencia en memoria.

1. **`server/realtime/presence.js`** — `export function createPresence()` (una instancia por
   servidor, nunca estado a nivel de módulo):
   - Estado: `Map<userId, { sockets: Set<socketId>, manualBusy, inSession, accountStatus }>`.
   - `connect(userId, socketId, accountStatus)`, `disconnect(userId, socketId)` (devuelve `true` si
     era el último socket), `setManualBusy(userId, busy)`, `setInSession(userId, bool)`,
     `setAccountStatus(userId, status)`.
   - `statusOf(userId)`: `"offline"` si no hay sockets o `accountStatus` es `hidden`, `suspended` o
     `deleted`; `"busy"` si `manualBusy` o `inSession`; si no `"available"`.
2. **`server/realtime/io.js`** — `export function attachRealtime(httpServer, app)`:
   - `const io = new Server(httpServer, { serveClient: false })`;
     `io.engine.use(app.locals.sessionMiddleware)` (receta oficial de Socket.IO con express-session).
   - `io.use(async (socket, next) => …)`: lee `socket.request.session?.userId`; sin sesión, usuario
     inexistente, no verificado o `suspended`/`deleted` → `next(new Error("UNAUTHENTICATED"))`; si
     no, `socket.data.user = user`.
   - `friendIdsOf(userId)`: matches con `unmatched_at is null`, sin bloqueo en ningún sentido, del
     otro lado un usuario no `deleted`.
   - En `connection`: `socket.join("user:<id>")`; `presence.connect(...)`; si el estado cambió,
     `presence:update { userId, status }` a `user:<friendId>` de cada amigo; emite al socket
     `presence:snapshot { statuses }` de todos sus amigos. Handler `presence:set-busy` (`{ busy:
     boolean }` con zod, ack `{ ok: true }`). En `disconnect`, si era el último socket, notifica.
   - Suscripciones a `events`: `MATCH_CREATED` → `match:new { matchId, user }` (perfil público del
     otro) a cada sala `user:<id>`; `USER_STATUS_CHANGED` → `presence.setAccountStatus`, notifica a
     los amigos y, si es `suspended`/`deleted`, `io.in("user:<id>").disconnectSockets(true)`.
   - `app.locals.realtime = { io, presence, emitToUser(userId, event, payload) }`.
   - Envuelve `io.close` para desuscribir los listeners de `events`. Devuelve `io`.
3. **`server/index.js`** — `attachRealtime(server, app)` justo después de `http.createServer(app)`.
4. **`server/test/presence.test.js`**: unidad de `createPresence` (multi-socket, `manualBusy`,
   `inSession`, `hidden` → offline) y con `startRealtimeServer()`: socket sin cookie →
   `connect_error` con `message` `"UNAUTHENTICATED"`; A y B amigos (`createMatch`): A recibe
   `presence:update` de B `available` al conectarse B, `busy` tras `presence:set-busy`, y `offline`
   sólo cuando B cierra su segundo socket (no con el primero); like mutuo vía HTTP sobre la misma app
   → `match:new` en los sockets de ambos.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un socket se conecta sin una sesión `tandem.sid` válida **THE SYSTEM SHALL** rechazarlo con `connect_error` cuyo mensaje es `"UNAUTHENTICATED"`.
2. **WHEN** un amigo tiene al menos un socket conectado y no está en sesión ni marcado No disponible **THE SYSTEM SHALL** informarlo `available`; **WHEN** marca No disponible o está en sesión **THE SYSTEM SHALL** informarlo `busy`; **WHEN** se cierra su último socket **THE SYSTEM SHALL** informarlo `offline`.
3. **WHEN** un usuario con dos pestañas abiertas cierra una **THE SYSTEM SHALL** mantener su estado sin cambios para sus amigos.
4. **WHEN** la cuenta de un amigo está en estado `hidden` **THE SYSTEM SHALL** informarlo `offline` a todos sus amigos.
5. **WHEN** un like mutuo crea un match **THE SYSTEM SHALL** emitir `match:new` a los sockets conectados de ambos usuarios.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                               # expect: exit 0
npm run build && npm run smoke             # expect: exit 0 (index.js con Socket.IO arranca)
npm run db:test:prepare                    # expect: exit 0
npm test -- server/test/presence.test.js   # expect: exit 0, 0 failed
npm test                                   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 20: realtime-presence (E3-T4)"   # lo ejecuta el equipo, no el agente
git tag step-20-realtime-presence   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-20-realtime-presence   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 21 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-20-realtime-presence
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E3-T5` — API de la lista de amigos con presencia

**Depends on:** `E3-T4` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existe la lista de amigos por HTTP con perfil público y estado de presencia. El estado sale de `req.app.locals.realtime?.presence`; sin servidor realtime adjunto (supertest pelado) todos figuran `offline`.

**Files**
- `server/friends/routes.js`
- `server/app.js`
- `server/test/friends.test.js`

**Implementación**

Lista de amigos por HTTP con el estado de presencia.

1. **`server/friends/routes.js`** — `createFriendsRouter()` con `requireOnboarded`:
   `GET /api/friends` → `[{ userId, matchId, displayName, age, nativeLanguage, learningLanguage,
   level, avatarPreset, hasPhoto, status }]` de los matches con `unmatched_at is null`, sin bloqueo
   en ningún sentido, excluyendo usuarios `deleted`, ordenados por nombre; `status` =
   `req.app.locals.realtime?.presence.statusOf(id) ?? "offline"` (sin servidor realtime adjunto,
   como en supertest, todos `offline`; cuentas `hidden` siempre `offline`).
2. **`server/app.js`** monta el router.
3. **`server/test/friends.test.js`**: A con dos amigos y un tercero sin match → la lista tiene sólo
   los dos, con perfil público (sin `email`) y `status` `"offline"`; un amigo `deleted` no aparece;
   un match con `unmatched_at` no aparece; con `startRealtimeServer()` y un socket de B conectado,
   `GET /api/friends` de A informa a B `available`; usuario sin onboarding → 403
   `ONBOARDING_REQUIRED`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un usuario pide `GET /api/friends` **THE SYSTEM SHALL** devolver sólo sus matches vigentes sin bloqueo, con perfil público sin `email` y `status` de presencia (`offline` si el amigo no está conectado).
2. **WHEN** un amigo tiene la cuenta `deleted` o el match tiene `unmatched_at` **THE SYSTEM SHALL** excluirlo de la lista.
3. **WHEN** el amigo tiene un socket conectado al servidor realtime **THE SYSTEM SHALL** informarlo `available` en `GET /api/friends`.
4. **WHEN** un usuario sin onboarding pide `GET /api/friends` **THE SYSTEM SHALL** responder 403 `"ONBOARDING_REQUIRED"`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                              # expect: exit 0
npm run db:test:prepare                   # expect: exit 0
npm test -- server/test/friends.test.js   # expect: exit 0, 0 failed
npm test                                  # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 21: friends-api (E3-T5)"   # lo ejecuta el equipo, no el agente
git tag step-21-friends-api   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-21-friends-api   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 22 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-21-friends-api
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E3-T6` — Cliente realtime y lista de amigos en vivo

**Depends on:** `E3-T5`, `E3-T3` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen el cliente Socket.IO con ciclo de vida propio (conecta en cualquier layout cuando hay un usuario verificado), los avisos globales de match y de amistad eliminada, y la lista de amigos con presencia en vivo; cierra la épica con toda la suite E2E en verde. El socket lo maneja `useRealtime()` de `socket.js`, invocado por `RealtimeRoot`, que envuelve todos los layouts: así las páginas `bare` (`/nivel`, `/sesion/:id` tras recargar) también tienen socket. `AppShell` no participa del tiempo real. Los avisos globales son overlays en `client/src/components/overlays/`, montados solos.

**Files**
- `client/src/lib/socket.js`
- `client/src/components/RealtimeRoot.jsx`
- `client/src/pages/friends/FriendsPage.jsx`
- `e2e/presence.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Cliente realtime con ciclo de vida propio, avisos globales y lista de amigos en vivo. Último paso
de la épica 03: su Verify corre toda la suite E2E.

1. **`client/src/lib/socket.js`** — dueño del ciclo de vida del socket:
   - un único socket `io({ autoConnect: false, withCredentials: true })` de `socket.io-client`;
   - `export function useRealtime()`: con `useMe()`, conecta cuando hay un usuario verificado y
     desconecta cuando `me` pasa a `null` (logout, `queryClient.clear()`); idempotente si se monta más
     de una vez;
   - `serverOffsetMs` actualizado con cada payload que trae `serverNow`;
     `export function useSocketEvent(event, handler)` (suscribe y desuscribe en el efecto).
2. **`client/src/components/RealtimeRoot.jsx`** — reemplaza el stub del paso 7 (envuelve todos los
   layouts: `bare` y `app`):
   - llama `useRealtime()`;
   - renderiza `<MatchModal />` (paso 19) una vez; `match:new` → invalida `["friends"]` y llama
     `showMatch(matchId, user)`. Como `DiscoverPage` también llama `showMatch` con el mismo `matchId`
     cuando el like responde `matched: true`, el store deduplica y sólo la primera instancia montada
     de `MatchModal` dibuja: un único diálogo por match. `DiscoverPage` no se edita en este paso;
   - `friend:removed` → invalida `["friends"]` (manejo global; ninguna página lo repite);
   - monta cada **overlay** de `client/src/components/overlays/*.jsx`:
     `const overlays = import.meta.glob("./overlays/*.jsx", { eager: true })` y renderiza el
     `default` de cada uno junto a `children`. Cada overlay se suscribe solo a sus eventos (pasos 24
     y 48 agregan overlays sin tocar este archivo).
3. **`client/src/pages/friends/FriendsPage.jsx`** — `route = { path: "/amigos", layout: "app",
   guard: "onboarded" }`. `h1` "Amigos"; interruptor propio `role="switch"` "No disponible" (emite
   `presence:set-busy`); una fila por amigo (`data-testid="friend-<id>"`, avatar, nombre, banderas,
   nivel, punto `data-testid="status-<id>"` + `data-status` + texto Disponible / Ocupado /
   Desconectado). `presence:snapshot` y `presence:update` actualizan `["friends"]` con
   `setQueryData`. Vacío: "Todavía no tenés amigos. Hacé match en Descubrir." con link.
4. **`e2e/presence.spec.js`** (`test.afterAll(closeDb)`): A y B listos y amigos (`createMatch`), dos
   `loginContext`. A abre `/amigos` → `status-<B>` en `offline`; B abre `/amigos` → A ve `available`;
   B activa "No disponible" → A ve `busy`; B cierra su contexto → A ve `offline`. C y D compatibles
   (interés exclusivo `art`) sin match: C ya dio like a D por API (`context.request.post` con
   `X-Tandem-Client`) y está en `/amigos`; D da "Me gusta" a C en `/descubrir` → C ve "¡Nuevo match!"
   y D en su lista sin recargar. En la página de D (que recibe la respuesta del like **y** `match:new`):
   primero se esperan las dos señales (el diálogo visible y C en la lista de amigos de D, que prueba
   que `match:new` ya se procesó); después `await page.waitForTimeout(500)` y
   `await expect(page.getByRole("dialog", { name: "¡Nuevo match!" })).toHaveCount(1)`. Un usuario sin amigos ve "Todavía no tenés amigos".
5. **`client/src/i18n/es.json` / `en.json`** — claves `friends.*` y `presence.*`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** corre `e2e/presence.spec.js` con dos contextos de navegador **THE SYSTEM SHALL** mostrar el punto de estado del amigo pasando de `available` a `busy` y a `offline` a medida que el segundo usuario se conecta, marca No disponible y cierra su contexto.
2. **WHEN** un like mutuo se completa mientras la otra persona está en `/amigos` **THE SYSTEM SHALL** mostrarle el diálogo "¡Nuevo match!" y el nuevo amigo en la lista sin recargar.
3. **WHEN** la respuesta del like con `matched: true` y el evento `match:new` llegan para el mismo `matchId` **THE SYSTEM SHALL** mostrar exactamente un diálogo "¡Nuevo match!" y seguir mostrando uno solo después de procesar ambas señales.
4. **WHEN** un usuario sin amigos abre `/amigos` **THE SYSTEM SHALL** mostrar "Todavía no tenés amigos".
5. **WHEN** corre `npm run test:e2e` completo al cerrar la épica **THE SYSTEM SHALL** salir con 0 (regresión de todos los specs anteriores).

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                               # expect: exit 0
npm run db:test:prepare                    # expect: exit 0
npm run test:e2e -- e2e/presence.spec.js   # expect: exit 0, 0 failed
npm run db:test:prepare                    # expect: exit 0 (base limpia antes de la suite completa)
npm run test:e2e                           # expect: exit 0, 0 failed (toda la suite: regresión de la épica)
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 22: friends-client (E3-T6)"   # lo ejecuta el equipo, no el agente
git tag step-22-friends-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-22-friends-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 23 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-22-friends-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

---

## Epic acceptance

La épica está hecha cuando todas sus tareas están `done` **y**:

1. **WHEN** dos usuarios compatibles se dan like **THE SYSTEM SHALL** mostrarlos como amigos con su estado de presencia en `GET /api/friends`.
2. **WHEN** corre `e2e/presence.spec.js` **THE SYSTEM SHALL** mostrar los cambios de estado del amigo en vivo, sin recargar la página.

```bash
npm run lint && npm run db:test:prepare && npm test
npm run test:e2e
```

Desde la raíz del proyecto. Ambos criterios se deciden con estos comandos.

## Pitfalls

- **Ids como string** — sin el type parser de `server/db.js` los ids `bigint` llegan como string y `Math.min`/comparaciones fallan en silencio.
- **Arrays en `db.raw`** — knex expande arrays de bindings en listas; usá subconsultas en vez de `= any(:array)`.
- **Listeners duplicados** — si `attachRealtime` no desuscribe en `close`, cada test suma listeners y los eventos llegan dos veces.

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
