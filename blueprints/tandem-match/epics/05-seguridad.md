# Epic 05: Seguridad

> Existen las herramientas de seguridad con desconocidos: bloqueo, unmatch, reporte con ocultamiento automático, panel admin y borrado de cuenta.

| | |
|---|---|
| **Epic id** | `05-seguridad` |
| **Tasks** | `E5-T1` … `E5-T2` … `E5-T3` … `E5-T4` … `E5-T5` … `E5-T6` … `E5-T7` (pasos 38, 39, 40, 41, 42, 43, 44 del blueprint) |
| **Depends on** | `04-sesion-tandem` (E5-T1 depende de E3-T5, E4-T1 y E4-T12); E5-T4 sólo depende del esquema |
| **Unlocks** | E6-T9 (paso 53) y el gate final |
| **Parallel with** | ninguna en la práctica (comparten `server/app.js` e i18n) |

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
| `blocks` | blocker_id, blocked_id | ocultan en ambos sentidos |
| `reports` | reason, details ≤ 500, status, resolution, resolved_by | 1 reporte → `hidden` |
| `users` | status (`hidden`/`suspended`/`deleted`), role, plan, deleted_at | soft-delete con anonimización |

## Contracts

**Consumed** — ya existe, no lo reconstruyas:

| From | Interface | Guarantee |
|---|---|---|
| `03-social`/`04-sesion-tandem` | `app.locals.realtime` (`invites.cancelPair`, `emitToUser`), `presence.setAccountStatus` | — |
| `01-base` | `requireAdmin`, `events.USER_STATUS_CHANGED` | — |

**Produced** — las épicas siguientes dependen de estas firmas exactas. Cambiar una las rompe:

| Export | Signature | Used by |
|---|---|---|
| `server/safety/visibility.js` → `friendshipBetween(a, b)` | match vigente y sin bloqueo | 03/04 (refactor), 06 |
| evento de socket `friend:removed` | `{ userId }` | cliente |
| `scripts/admin-promote.js` → `promoteAdmin(db, email)` | `→ boolean`; CLI con salidas 0/1/2 | operación |

## Conventions that bite in this area

- Una sola regla de amistad (`friendshipBetween`) para amigos, presencia e invitaciones.
- Nunca `DELETE FROM users`: anonimizar y marcar `deleted`.
- Los scripts de CLI salen con códigos distintos por causa para que los gates puedan assertarlos.

Reglas completas del proyecto: `CLAUDE.md`. Reglas por área: `.claude/rules/*.md`. Ambas están en la raíz del proyecto: el Bootstrap las copió desde el `workspace/` del bundle antes de la primera tarea.

---

## Tasks

En el mismo orden que `tasks.json`. Ese orden es el orden de construcción: trabajá de arriba hacia abajo y no reordenes por prioridad.

### `E5-T1` — API de bloqueo, unmatch y reporte

**Depends on:** `E3-T5`, `E4-T1`, `E4-T12` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen el bloqueo, el unmatch y el reporte con ocultamiento automático de la cuenta reportada al primer reporte, aplicados en feed y amigos. Centralizá la regla de amistad en `friendshipBetween` de `server/safety/visibility.js` y usala desde amigos (este paso) y desde presencia e invitaciones (paso 39).

**Files**
- `server/safety/visibility.js`
- `server/safety/routes.js`
- `server/friends/routes.js`
- `server/app.js`
- `server/test/safety.test.js`

**Implementación**

Bloqueo, unmatch y reporte con ocultamiento automático, por HTTP.

1. **`server/safety/visibility.js`** — suma `friendshipBetween(a, b)` (match con `unmatched_at is
   null` y sin bloqueo en ningún sentido → `{ matchId }` o `null`).
2. **`server/safety/routes.js`** — `createSafetyRouter()` con `requireOnboarded`:
   - `POST /api/blocks/:userId` (204): sobre uno mismo → 422 `VALIDATION_ERROR`; inserta `blocks`
     (`on conflict do nothing`), pone `unmatched_at = now()` en el match del par si existe, llama
     `req.app.locals.realtime?.invites.cancelPair(a, b)` y emite `friend:removed { userId }` a ambos
     con `req.app.locals.realtime?.emitToUser`.
   - `POST /api/reports` (201): body `{ reportedId, reason, details? }` con `reason` en `spam`,
     `harassment`, `inappropriate`, `underage`, `other`, `recorded_without_consent` (agregado por la
     migración `002` del paso 34) y `details` ≤ 500 (si no, 422); sobre uno mismo
     → 422; inserta el reporte `open`; si el reportado está `active`, lo pasa a `hidden` y emite
     `EVENTS.USER_STATUS_CHANGED { userId, status: "hidden" }`; si hay una videollamada abierta entre
     ambos, la corta con `req.app.locals.realtime?.sessions.calls.endBetween(reporterId, reportedId,
     "reported")`.
3. **`server/friends/routes.js`** — `DELETE /api/friends/:userId` (204): pone `unmatched_at` en el
   match vigente (si no hay, 404), cancela la invitación pendiente del par y emite `friend:removed`
   a ambos. `GET /api/friends` pasa a usar `friendshipBetween`/la misma regla.
4. **`server/app.js`** monta `createSafetyRouter()`.
5. **`server/test/safety.test.js`**: bloqueo → 1 fila en `blocks`, `matches.unmatched_at` no nulo,
   ninguno ve al otro en `GET /api/friends` ni en `GET /api/discover`; unmatch → fuera de amigos sin
   fila en `blocks`; reporte → fila `open` y reportado `hidden`; reportado `hidden` → fuera del feed
   de un tercero compatible y `offline` en `GET /api/friends` de sus amigos; motivo `recorded_without_consent` → 201; con una fila de `tandem_sessions` abierta del par (`ended_at` nulo) y una fila `video_calls`
   `active` en ella, ambas insertadas por SQL con `db(...)` (insertadas **después** de levantar el servidor
   con `server = await startRealtimeServer()` y de `await
   server.app.locals.realtime.sessions.calls.ready` en el `beforeEach` de ese caso, así la limpieza de
   arranque del paso 34 no las cierra), reportar → la fila queda `ended` con `end_reason = 'reported'` (funciona
   porque `endBetween` del paso 34 busca la llamada abierta en la base, no en memoria); motivo `"rude"` → 422,
   `details` de 501 caracteres → 422, reportarse o bloquearse a sí mismo → 422. Ninguna interferencia entre archivos es posible: `vitest.config.js` fija `fileParallelism: false`,
   `resetUserData()` vacía `users` con `truncate ... cascade` (arrastra `tandem_sessions` y
   `video_calls`) y en `npm run ci` Playwright corre recién después de que terminó `vitest run`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** A bloquea a B **THE SYSTEM SHALL** insertar una fila en `blocks`, fijar `matches.unmatched_at` del par y sacar a cada uno de `GET /api/friends` y de `GET /api/discover` del otro.
2. **WHEN** A deshace el match con B **THE SYSTEM SHALL** fijar `matches.unmatched_at` y sacar a cada uno de la lista de amigos del otro sin crear un bloqueo.
3. **WHEN** A reporta a B con un motivo de {spam, harassment, inappropriate, underage, recorded_without_consent, other} **THE SYSTEM SHALL** insertar un reporte `open` y pasar `users.status` de B a `hidden` en ese primer reporte.
4. **WHEN** B está `hidden` **THE SYSTEM SHALL** excluirlo del feed de cualquier usuario compatible y mostrarlo `offline` en `GET /api/friends` de sus amigos.
5. **WHEN** un reporte usa un motivo desconocido o detalles de más de 500 caracteres, o un usuario se reporta o bloquea a sí mismo **THE SYSTEM SHALL** responder 422 `"VALIDATION_ERROR"`.
6. **WHEN** A reporta a B mientras tienen una videollamada activa **THE SYSTEM SHALL** terminar la llamada con `end_reason = 'reported'`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                             # expect: exit 0
npm run db:test:prepare                  # expect: exit 0
npm test -- server/test/safety.test.js   # expect: exit 0, 0 failed
npm test                                 # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 38: safety-api (E5-T1)"   # lo ejecuta el equipo, no el agente
git tag step-38-safety-api   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-38-safety-api   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 39 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-38-safety-api
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E5-T2` — Bloqueos y cuentas ocultas en tiempo real

**Depends on:** `E5-T1` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existe la aplicación de bloqueos y cuentas ocultas en la capa realtime: aviso de amistad eliminada, invitaciones canceladas y rechazadas. Una sola regla de amistad para amigos, presencia e invitaciones: si cada módulo tiene su propia consulta, un bloqueo se escapa por alguno.

**Files**
- `server/realtime/io.js`
- `server/realtime/invites.js`
- `server/test/safety-realtime.test.js`

**Implementación**

La capa realtime respeta bloqueos y cuentas ocultas.

1. **`server/realtime/io.js`** — `friendIdsOf` usa la misma regla que `friendshipBetween` de
   `server/safety/visibility.js` (una sola fuente de verdad de la amistad).
2. **`server/realtime/invites.js`** — `invite:send` y `invite:respond` validan con
   `friendshipBetween` (sin amistad → `NOT_FRIENDS`).
3. **`server/test/safety-realtime.test.js`** con `startRealtimeServer()`: A y B amigos conectados; A
   bloquea por HTTP → los sockets de ambos reciben `friend:removed` y luego A invitando a B recibe
   ack `NOT_FRIENDS`; con una invitación pendiente entre C y D, C bloquea a D → ambos reciben
   `invite:expired`; E reportado (`hidden`) → su amigo F conectado recibe `presence:update` con
   `offline` y F invitando a E recibe `NOT_AVAILABLE`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** A bloquea a B con ambos conectados **THE SYSTEM SHALL** emitir `friend:removed` a los sockets de ambos y responder `"NOT_FRIENDS"` a cualquier invitación posterior entre ellos.
2. **WHEN** el par tenía una invitación pendiente al bloquearse **THE SYSTEM SHALL** cancelarla y emitir `invite:expired` a ambos.
3. **WHEN** B pasa a `hidden` **THE SYSTEM SHALL** informar `offline` a sus amigos conectados y responder `"NOT_AVAILABLE"` a las invitaciones dirigidas a B.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                      # expect: exit 0
npm run db:test:prepare                           # expect: exit 0
npm test -- server/test/safety-realtime.test.js   # expect: exit 0, 0 failed
npm test                                          # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 39: safety-realtime (E5-T2)"   # lo ejecuta el equipo, no el agente
git tag step-39-safety-realtime   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-39-safety-realtime   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 40 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-39-safety-realtime
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E5-T3` — Menú de seguridad en perfil de amigo y sesión

**Depends on:** `E5-T2`, `E4-T6`, `E4-T15` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existe el menú de seguridad (dejar de ser amigos, bloquear, reportar) en el perfil del amigo y en la sesión. Tras bloquear o reportar desde una sesión, el cliente emite `session:leave`: nadie sigue en una sesión con alguien a quien bloqueó.

**Files**
- `client/src/components/SafetyMenu.jsx`
- `client/src/pages/friends/FriendProfilePage.jsx`
- `client/src/pages/session/SessionPage.jsx`
- `e2e/safety.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Menú de seguridad en el perfil del amigo y en la sesión.

1. **`client/src/components/SafetyMenu.jsx`** — botón "Opciones" que abre un menú con "Dejar de ser
   amigos", "Bloquear" (con confirmación) y "Reportar" (diálogo con `radiogroup` "Motivo": Spam,
   Acoso, Contenido inapropiado, Menor de edad, "Grabó o capturó sin mi consentimiento"
   (`recorded_without_consent`), Otro; `textarea` "Detalles (opcional)" con contador
   500; confirma con "Gracias, revisaremos el reporte"). Tras bloquear o reportar desde una sesión,
   emite `session:leave`. `friend:removed` ya lo maneja globalmente `RealtimeRoot` (paso 22): este
   componente no se suscribe.
2. **`client/src/pages/friends/FriendProfilePage.jsx`** — muestra `SafetyMenu` en el encabezado;
   tras "Dejar de ser amigos" o "Bloquear" navega a `/amigos`.
3. **`client/src/pages/session/SessionPage.jsx`** — muestra `SafetyMenu` en el encabezado.
4. **`e2e/safety.spec.js`** (`test.afterAll(closeDb)`): A, B y C listos; A amigo de B y de C. A en
   `/amigos/<B>` → "Opciones" → "Bloquear" → confirma → URL `/amigos` sin B; B (otro contexto en
   `/amigos`) deja de ver a A sin recargar; A reporta a C con "Spam" → "Gracias, revisaremos el
   reporte" y `users.status` de C es `hidden` (con `db`); A "Dejar de ser amigos" con un amigo D → D
   desaparece de su lista. Reporte durante una videollamada: A y E en una sesión extendida con
   videollamada activa (mismo flujo que `e2e/video-call.spec.js`); A abre "Opciones" en la sesión →
   "Reportar" con "Grabó o capturó sin mi consentimiento" → en ambos desaparece `remote-video`, la fila
   de `video_calls` queda con `end_reason = 'reported'` y `users.status` de E es `hidden`.
5. **`client/src/i18n/es.json` / `en.json`** — claves `safety.*`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** A elige "Bloquear" en el perfil de B y confirma **THE SYSTEM SHALL** llevar a A a `/amigos` sin B, y B SHALL dejar de ver a A en su lista sin recargar.
2. **WHEN** A reporta a C con el motivo "Spam" **THE SYSTEM SHALL** mostrar "Gracias, revisaremos el reporte" y dejar a C con `users.status = 'hidden'`.
3. **WHEN** A elige "Dejar de ser amigos" con D **THE SYSTEM SHALL** sacar a D de la lista de A.
4. **WHEN** A reporta durante una videollamada con el motivo "Grabó o capturó sin mi consentimiento" **THE SYSTEM SHALL** cortar la llamada en ambos y dejar al reportado con `users.status = 'hidden'`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                             # expect: exit 0
npm run db:test:prepare                  # expect: exit 0
npm run test:e2e -- e2e/safety.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 40: safety-client (E5-T3)"   # lo ejecuta el equipo, no el agente
git tag step-40-safety-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-40-safety-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 41 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-40-safety-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E5-T4` — Promoción de admins por CLI

**Depends on:** `E1-T3` · **Priority:** p1 — metadato para recortes de alcance, no un orden de ejecución

Existe el script `admin:promote` que da rol admin a una cuenta existente, con códigos de salida y mensajes distintos por causa. Los tres resultados tienen código y mensaje propios (0 promovido, 1 no existe, 2 uso); el test los asserta ejecutando el script con `spawnSync`, igual que el test del seed demo. Mensajes en ASCII para no depender del locale.

**Files**
- `scripts/admin-promote.js`
- `server/test/admin-promote.test.js`

**Implementación**

Promoción de admins por línea de comandos.

1. **`scripts/admin-promote.js`** — primera línea `import "dotenv/config";`.
   - `export async function promoteAdmin(db, email)` → `true` si actualizó `role = 'admin'` (busca
     por `lower(email)`), `false` si no existe.
   - Ejecución directa (mismo chequeo de `process.argv[1]` que `scripts/seed-demo.js`), con estos
     mensajes literales (ASCII, para no depender del locale):
     - sin argumento → `console.error("Uso: npm run admin:promote -- email")` y `process.exit(2)`
       antes de conectarse a la base;
     - email inexistente → `console.error("No existe un usuario con el email " + email)` y
       `process.exit(1)`;
     - promovido → `console.log("Usuario promovido a admin: " + email)` y salida 0.
     Knex con la config de `knexfile.js` y `destroy()` antes de salir.
2. **`server/test/admin-promote.test.js`**:
   - `promoteAdmin(db, email)` con un usuario existente → `true` y `role` `admin`; con
     `nadie@example.invalid` → `false` y ninguna fila cambiada;
   - `spawnSync(process.execPath, ["scripts/admin-promote.js", "nobody@example.invalid"], {
     encoding: "utf8" })` → `status` 1 y `stderr` contiene "No existe un usuario con el email
     nobody@example.invalid" (el proceso hereda `NODE_ENV=test`, así que `knexfile.js` usa
     `DATABASE_URL_TEST`);
   - `spawnSync(process.execPath, ["scripts/admin-promote.js"], { encoding: "utf8" })` → `status` 2 y
     `stderr` contiene "Uso: npm run admin:promote -- email";
   - con el email de un usuario creado en el test → `status` 0 y `role` `admin` en la base.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** `promoteAdmin(db, email)` recibe el email de un usuario existente **THE SYSTEM SHALL** fijar `role = 'admin'` y devolver `true`, y con un email inexistente SHALL devolver `false` sin cambiar filas.
2. **WHEN** `node scripts/admin-promote.js` corre con un email inexistente **THE SYSTEM SHALL** salir con código 1 e imprimir "No existe un usuario con el email" seguido del email.
3. **WHEN** `node scripts/admin-promote.js` corre sin argumento **THE SYSTEM SHALL** salir con código 2 e imprimir "Uso: npm run admin:promote -- email".

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                    # expect: exit 0
npm run db:test:prepare                         # expect: exit 0
npm test -- server/test/admin-promote.test.js   # expect: exit 0, 0 failed (incluye los códigos de salida 1 y 2 y sus mensajes, vía spawnSync)
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 41: admin-cli (E5-T4)"   # lo ejecuta el equipo, no el agente
git tag step-41-admin-cli   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-41-admin-cli   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 42 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-41-admin-cli
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E5-T5` — API del panel de administración

**Depends on:** `E5-T1` · **Priority:** p1 — metadato para recortes de alcance, no un orden de ejecución

Existen las rutas de administración: reportes con contexto, restaurar o suspender cuentas y asignar plan. Suspender borra las filas de `session` y emite `USER_STATUS_CHANGED`, que es lo que hace que `io.js` corte los sockets abiertos del suspendido.

**Files**
- `server/admin/routes.js`
- `server/app.js`
- `server/test/admin.test.js`

**Implementación**

API del panel de administración.

1. **`server/admin/routes.js`** — `createAdminRouter()` con `requireAdmin` (401 anónimo, 403
   `FORBIDDEN` no admin):
   - `GET /api/admin/reports?status=open|resolved` (default `open`, `limit` ≤ 100) con resumen de
     reportante y reportado.
   - `GET /api/admin/reports/:id` → `{ report, reportedUser, messages, hadVideoCall }` (`hadVideoCall`:
     si existe alguna fila de `video_calls` con `started_at` en sesiones del par) con `messages` = los últimos
     20 `session_messages` (más nuevos primero) de sesiones entre reportante y reportado.
   - `POST /api/admin/reports/:id/actions { action: "restore" | "suspend" }`: `restore` → reportado
     `active`; `suspend` → `suspended` y borra sus sesiones (`delete from "session" where
     sess->>'userId' = ?`); en ambos casos resuelve **todos** los reportes `open` de ese usuario
     (`status = 'resolved'`, `resolution`, `resolved_by`, `resolved_at`) y emite
     `EVENTS.USER_STATUS_CHANGED`.
   - `POST /api/admin/users/:id/plan { plan: "free" | "plus" }`.
   - `GET /api/admin/users?email=` (búsqueda exacta por email, para asignar plan).
2. **`server/app.js`** monta `createAdminRouter()`.
3. **`server/test/admin.test.js`**: `/api/admin/reports` → 401 anónimo y 403 usuario común; detalle
   con ≤ 20 mensajes del par (creá 25); `restore` → `active` y reportes resueltos; `suspend` →
   `suspended`, sus filas de `session` borradas y un login posterior 403 `ACCOUNT_SUSPENDED`; plan
   `plus` y vuelta a `free`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un usuario que no es admin llama a cualquier ruta `/api/admin/*` **THE SYSTEM SHALL** responder 403 `"FORBIDDEN"`, y 401 si es anónimo.
2. **WHEN** un admin abre un reporte **THE SYSTEM SHALL** devolver el perfil del reportado y como máximo los últimos 20 mensajes entre reportante y reportado.
3. **WHEN** un admin aplica `restore` **THE SYSTEM SHALL** pasar al reportado a `active` y resolver sus reportes abiertos; **WHEN** aplica `suspend` **THE SYSTEM SHALL** pasarlo a `suspended`, borrar sus sesiones y responder 403 `"ACCOUNT_SUSPENDED"` a su siguiente login.
4. **WHEN** un admin fija el plan en `plus` o `free` **THE SYSTEM SHALL** guardarlo en `users.plan`.
5. **WHEN** un admin abre un reporte **THE SYSTEM SHALL** indicar con `hadVideoCall` si el par llegó a tener una videollamada.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                            # expect: exit 0
npm run db:test:prepare                 # expect: exit 0
npm test -- server/test/admin.test.js   # expect: exit 0, 0 failed
npm test                                # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 42: admin-api (E5-T5)"   # lo ejecuta el equipo, no el agente
git tag step-42-admin-api   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-42-admin-api   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 43 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-42-admin-api
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E5-T6` — API de borrado de cuenta con anonimización

**Depends on:** `E2-T1`, `E2-T6` · **Priority:** p1 — metadato para recortes de alcance, no un orden de ejecución

Existe el borrado de cuenta por la propia persona: anonimiza sus datos, conserva sus mensajes y bloquea el login. Nunca `DELETE FROM users`: se anonimiza y se marca `deleted`, así los mensajes del compañero siguen teniendo autor.

**Files**
- `server/profile/routes.js`
- `server/test/account-deletion.test.js`

**Implementación**

Borrado de cuenta por la propia persona, con anonimización.

1. **`server/profile/routes.js`** — `DELETE /api/me { password }` (`requireAuth`): contraseña
   incorrecta → 401 `INVALID_CREDENTIALS`; si no, en una transacción: `email =
   'deleted-<id>@deleted.invalid'`, `display_name = 'Usuario eliminado'`, `bio = null`,
   `avatar_preset = null`, `avatar_path = null` (borra el archivo con `deleteUpload`),
   `password_hash` = hash de 32 bytes aleatorios, `status = 'deleted'`, `deleted_at = now()`; borra
   sus filas de `session`; los `session_messages` se conservan. Emite `EVENTS.USER_STATUS_CHANGED {
   userId, status: "deleted" }` y destruye la sesión actual. 204.
2. **`server/test/account-deletion.test.js`**: clave mala → 401 y nada cambia; clave buena → 204,
   `email` = `deleted-<id>@deleted.invalid`, `display_name` = `Usuario eliminado`, `bio` y avatar en
   `null`, `status` `deleted`; los mensajes que había mandado siguen en `session_messages`; login con
   el email y la clave originales → 401 `INVALID_CREDENTIALS`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un usuario pide `DELETE /api/me` con una contraseña incorrecta **THE SYSTEM SHALL** responder 401 `"INVALID_CREDENTIALS"` sin cambiar nada.
2. **WHEN** un usuario borra su cuenta con la contraseña correcta **THE SYSTEM SHALL** anonimizar email, nombre (`"Usuario eliminado"`), bio y avatar, marcar `status = 'deleted'` y conservar sus `session_messages`.
3. **WHEN** alguien intenta iniciar sesión con los datos de una cuenta borrada **THE SYSTEM SHALL** responder 401 `"INVALID_CREDENTIALS"`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                       # expect: exit 0
npm run db:test:prepare                            # expect: exit 0
npm test -- server/test/account-deletion.test.js   # expect: exit 0, 0 failed
npm test                                           # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 43: account-deletion-api (E5-T6)"   # lo ejecuta el equipo, no el agente
git tag step-43-account-deletion-api   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-43-account-deletion-api   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 44 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-43-account-deletion-api
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E5-T7` — Panel admin y borrado de cuenta en la UI

**Depends on:** `E5-T5`, `E5-T6`, `E5-T3` · **Priority:** p1 — metadato para recortes de alcance, no un orden de ejecución

Existen el panel de administración y el borrado de cuenta desde el perfil; cierra la épica con toda la suite E2E en verde. La guarda `admin` del cliente es cosmética; el servidor ya rechaza a no admins con 403. El rol admin sólo se otorga por CLI.

**Files**
- `client/src/pages/admin/AdminPage.jsx`
- `client/src/pages/profile/ProfilePage.jsx`
- `e2e/admin.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Panel admin y borrado de cuenta en la UI. Último paso de la épica 05: su Verify corre toda la suite
E2E.

1. **`client/src/pages/admin/AdminPage.jsx`** — `route = { path: "/admin", layout: "app", guard:
   "admin" }`. `h1` "Administración"; tabla de reportes abiertos (motivo, fecha, reportante,
   reportado); detalle con perfil y últimos mensajes; botones "Restaurar" y "Suspender" con
   confirmación; buscador por email con selector de plan (free / plus). Vacío: "No hay reportes
   abiertos.".
2. **`client/src/pages/profile/ProfilePage.jsx`** — suma "Eliminar cuenta" (diálogo con
   "Contraseña" y "Eliminar definitivamente"; éxito → `queryClient.clear()` y navega a `/`) y, si
   `role === "admin"`, un link "Administración" a `/admin`.
3. **`e2e/admin.spec.js`** (`test.afterAll(closeDb)`): admin (`createReadyUser({ role: "admin" })`)
   con un reporte abierto (insertado con `db`) → `/admin` lista el nombre del reportado → "Suspender"
   → confirma → el reporte desaparece y `users.status` es `suspended`; un usuario común en `/admin` →
   URL `/descubrir`; un usuario borra su cuenta desde `/perfil` con su contraseña → URL `/` y
   `loginContext` con sus datos originales lanza.
4. **`client/src/i18n/es.json` / `en.json`** — claves `admin.*` y `deleteAccount.*`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un admin abre `/admin` con un reporte abierto **THE SYSTEM SHALL** listarlo con el nombre del reportado, y tras "Suspender" y confirmar SHALL sacarlo de la lista y dejar al usuario `suspended`.
2. **WHEN** un usuario común abre `/admin` **THE SYSTEM SHALL** llevarlo a `/descubrir`.
3. **WHEN** un usuario elimina su cuenta desde `/perfil` con su contraseña **THE SYSTEM SHALL** llevarlo a `/` y su login posterior con los mismos datos SHALL fallar.
4. **WHEN** corre `npm run test:e2e` completo al cerrar la épica **THE SYSTEM SHALL** salir con 0 (regresión de todos los specs anteriores).

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                            # expect: exit 0
npm run db:test:prepare                 # expect: exit 0
npm run test:e2e -- e2e/admin.spec.js   # expect: exit 0, 0 failed
npm run db:test:prepare                 # expect: exit 0 (base limpia antes de la suite completa)
npm run test:e2e                        # expect: exit 0, 0 failed (toda la suite: regresión de la épica)
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 44: admin-client (E5-T7)"   # lo ejecuta el equipo, no el agente
git tag step-44-admin-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-44-admin-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 45 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-44-admin-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

---

## Epic acceptance

La épica está hecha cuando todas sus tareas están `done` **y**:

1. **WHEN** una cuenta recibe su primer reporte **THE SYSTEM SHALL** desaparecer del feed y verse desconectada para sus amigos hasta que un admin la restaure.
2. **WHEN** un admin suspende una cuenta **THE SYSTEM SHALL** cerrar sus sesiones y rechazar su login con 403 `"ACCOUNT_SUSPENDED"`.

```bash
npm run lint && npm run db:test:prepare && npm test
npm run test:e2e
```

Desde la raíz del proyecto. Ambos criterios se deciden con estos comandos.

## Pitfalls

- **Reglas de amistad duplicadas** — si amigos, presencia e invitaciones tienen consultas propias, un bloqueo se filtra por alguna.
- **Sesiones de un suspendido** — borrar filas de `session` no corta sockets abiertos: emití `USER_STATUS_CHANGED` para que `io.js` los desconecte.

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
