# Epic 04: Sesión tándem

> Existe el núcleo del producto: invitar a un amigo en verde y practicar 15 minutos con reloj del servidor, dos fases, sugerencias, reconexión, extensión, notas de voz y videollamada 1:1 integrada.

| | |
|---|---|
| **Epic id** | `04-sesion-tandem` |
| **Tasks** | `E4-T1` … `E4-T2` … `E4-T3` … `E4-T4` … `E4-T5` … `E4-T6` … `E4-T7` … `E4-T8` … `E4-T9` … `E4-T10` … `E4-T11` … `E4-T12` … `E4-T13` … `E4-T14` … `E4-T15` (pasos 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37 del blueprint) |
| **Depends on** | `03-social` |
| **Unlocks** | `05-seguridad`, `06-practica-gamificacion` (E6-T7, paso 51) |
| **Parallel with** | ninguna en la práctica (comparten `server/app.js`, `server/realtime/io.js` e i18n) |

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
| `tandem_sessions` | started_at, phase_switch_at, scheduled_end_at, first/second_language, extended, ended_at, end_reason | timestamps del servidor |
| `session_messages` | text (≤ 1000) o voice (audio_path, audio_mime, audio_duration_ms ≤ 60000) | se conservan siempre |
| `session_suggestions` | session_id, match_id, question_id, helper_id | base de "sin repetir por par" |
| invitaciones | sólo en memoria | vencen a los `INVITE_TTL_SEC` |
| `video_calls` (migración `002`) | session_id, proposer_id, status, started_at, ended_at, end_reason | sólo metadatos; nunca audio ni video; una abierta por sesión (índice único parcial) |
| `reports.reason` | nuevo valor `recorded_without_consent` (migración `002`) | lo usa `05-seguridad` |

## Contracts

**Consumed** — ya existe, no lo reconstruyas:

| From | Interface | Guarantee |
|---|---|---|
| `03-social` | `attachRealtime`, `createPresence`, `app.locals.realtime`, `friendIdsOf` | — |
| `02-perfil` | `users.level`, `topic_questions`, `uploads.js` | — |

**Produced** — las épicas siguientes dependen de estas firmas exactas. Cambiar una las rompe:

| Export | Signature | Used by |
|---|---|---|
| `server/realtime/sessions.js` → `createSessionEngine` | `startSession({ matchId, inviterId, inviteeId })`, `endSession(id, reason)` idempotente | 05, 06 |
| `server/realtime/invites.js` → `createInvites` | `cancelPair(a, b)`, `stopAll()` | 05 |
| evento `session.ended` | `{ sessionId, userIds, endReason, extended, durationSec }` | 06 |
| eventos de socket `session:*`, `invite:*` | contrato de §5 del blueprint (repetido abajo en cada tarea) | cliente |
| `server/realtime/calls.js` → `createCallEngine` (vía `sessions.calls`) | `endForSession(sessionId)`, `endBetween(a, b, reason)`, `onLastSocketDisconnected(userId)`; handlers `call:*` en `registerSessionHandlers` | 05 (reporte corta la llamada) |
| `server/calls/ice.js` → `createIceProvider` | `getIceServers() → Promise<RTCIceServer[]>` (TURN de Cloudflare o STUN) | cliente |
| `client/src/call/quality.js` | `TIERS`, `VIDEO_CONSTRAINTS`, `nextTier(currentTierId, samples)`, `statsToSample(stats)`, `encodingFor(tierId)` | cliente |

## Conventions that bite in this area

- Todo tiempo sale de `config.timings`; un número literal en `setTimeout` dentro de `server/realtime/` rompe un test.
- Cada evento de sesión lleva `serverNow`; el cliente nunca cuenta el tiempo sólo con su reloj.
- Las sugerencias van a `user:<helperId>`, nunca a la sala `session:<id>`.
- La llamada vive sólo dentro de una sesión activa; el servidor reenvía señalización únicamente al otro participante y nunca toca medios.
- Los números de calidad (escalas, bitrates, umbrales, intervalo de stats) sólo existen en `client/src/call/quality.js`.

Reglas completas del proyecto: `CLAUDE.md`. Reglas por área: `.claude/rules/*.md`. Ambas están en la raíz del proyecto: el Bootstrap las copió desde el `workspace/` del bundle antes de la primera tarea.

---

## Tasks

En el mismo orden que `tasks.json`. Ese orden es el orden de construcción: trabajá de arriba hacia abajo y no reordenes por prioridad.

### `E4-T1` — Invitaciones en memoria y creación de sesión

**Depends on:** `E3-T4` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen las invitaciones en memoria entre dos amigos en verde, con vencimiento y rechazo, y la aceptación que crea la sesión tándem y pone a ambos en ocupado. Las invitaciones viven sólo en memoria (una instancia). El vencimiento sale de `config.timings.inviteTtlSec`; nada de números literales en `setTimeout`. Revalidá disponibilidad y amistad al aceptar, no sólo al invitar.

**Files**
- `server/realtime/invites.js`
- `server/realtime/sessions.js`
- `server/realtime/io.js`
- `server/test/invites.test.js`

**Implementación**

Invitaciones en memoria entre amigos en verde y creación de la sesión al aceptar.

1. **`server/realtime/invites.js`** — `export function createInvites({ io, presence, startSession
   })`:
   - Estado: `Map<inviteId, { id, fromId, toId, pairKey, expiresAt, timer }>` y `Map<pairKey,
     inviteId>` con `pairKey = "<menor>:<mayor>"`.
   - `invite:send { toUserId }` (zod): mismo usuario → `VALIDATION_ERROR`; no son amigos (match
     vigente y sin bloqueo) → `NOT_FRIENDS`; `presence.statusOf` de cualquiera distinto de
     `"available"` → `NOT_AVAILABLE`; ya hay invitación del par → `INVITE_PENDING`. Si no: crea la
     invitación con `expiresAt = Date.now() + config.timings.inviteTtlSec * 1000`, timer de
     vencimiento con ese mismo valor, emite `invite:received { inviteId, from, expiresAt, serverNow
     }` a `user:<toId>` y responde ack `{ ok: true, inviteId, expiresAt }`.
   - `invite:respond { inviteId, accept }`: sólo el invitado; inexistente o vencida →
     `INVITE_EXPIRED`. `accept: false` → borra y emite `invite:declined` a `user:<fromId>`.
     `accept: true` → revalida que ambos sigan `available` y amigos (si no, `NOT_AVAILABLE`) →
     `startSession({ matchId, inviterId, inviteeId })` → borra la invitación.
   - Vencimiento: borra y emite `invite:expired { inviteId }` a los dos.
   - `cancelPair(a, b)` (cancela y emite `invite:expired` a ambos; lo usa el paso 38) y `stopAll()`.
2. **`server/realtime/sessions.js`** — versión inicial: `export function createSessionEngine({ io,
   presence })` con `startSession({ matchId, inviterId, inviteeId })`: inserta la fila de
   `tandem_sessions` con los timestamps del servidor (`started_at = now`, `phase_switch_at = now +
   config.timings.phaseSwitchSec`, `scheduled_end_at = now + config.timings.sessionDurationSec`,
   `first_language` = idioma que aprende el invitado, `second_language` = idioma que aprende quien
   invita), une los sockets (`io.in("user:<id>").socketsJoin("session:<id>")`),
   `presence.setInSession(id, true)` para los dos (y notifica a sus amigos) y emite
   `session:started { sessionId }` a ambos. El paso 25 agrega relojes, chat y cierre.
3. **`server/realtime/io.js`** — crea `sessions` e `invites`, registra los handlers `invite:*` en cada
   socket, agrega `invites` y `sessions` a `app.locals.realtime`, y su `close` llama `stopAll()`.
4. **`server/test/invites.test.js`** con `startRealtimeServer()` y dos o tres sockets: invitación
   válida → `invite:received` con `expiresAt` ≈ ahora + `INVITE_TTL_SEC` (2 s en tests); B ocupado
   (`presence:set-busy`) → ack `NOT_AVAILABLE` y B no recibe nada; segunda invitación del par →
   `INVITE_PENDING`; rechazo → `invite:declined` en A; sin respuesta → `invite:expired` en ambos y
   luego aceptar → `INVITE_EXPIRED`; aceptar → 1 fila en `tandem_sessions`, `session:started` en
   ambos con el mismo id y los dos `busy`; invitar a alguien en sesión → `NOT_AVAILABLE`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** A envía `invite:send` a su amigo B y ambos están `available` **THE SYSTEM SHALL** emitir `invite:received` a B con `expiresAt` igual a ahora más `INVITE_TTL_SEC`.
2. **WHEN** alguno de los dos está `busy` u `offline`, o el par ya tiene una invitación pendiente **THE SYSTEM SHALL** responder el ack con `ok: false` y código `"NOT_AVAILABLE"` o `"INVITE_PENDING"`, sin emitir nada a B.
3. **WHEN** B rechaza **THE SYSTEM SHALL** emitir `invite:declined` a A, y **WHEN** nadie responde durante `INVITE_TTL_SEC` **THE SYSTEM SHALL** emitir `invite:expired` a ambos y responder `"INVITE_EXPIRED"` a una aceptación posterior.
4. **WHEN** B acepta **THE SYSTEM SHALL** insertar una fila en `tandem_sessions`, emitir `session:started` con su id a ambos e informar a los dos como `busy`.
5. **WHEN** se invita a un usuario que ya está en una sesión **THE SYSTEM SHALL** responder el ack con `"NOT_AVAILABLE"`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                              # expect: exit 0
npm run db:test:prepare                   # expect: exit 0
npm test -- server/test/invites.test.js   # expect: exit 0, 0 failed
npm test                                  # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 23: invites-server (E4-T1)"   # lo ejecuta el equipo, no el agente
git tag step-23-invites-server   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-23-invites-server   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 24 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-23-invites-server
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T2` — Invitar desde amigos y responder en un diálogo

**Depends on:** `E4-T1`, `E3-T6` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen el botón de invitación en la lista de amigos y el diálogo para aceptar o rechazar, que lleva a ambos a la sesión. El diálogo es un overlay global (`client/src/components/overlays/`): lo monta `RealtimeRoot` sin editarlo, así una invitación llega aunque la persona esté en una página sin `AppShell`. Hasta el paso 27 la URL `/sesion/<id>` muestra `NotFound`; el spec sólo verifica la URL.

**Files**
- `client/src/pages/friends/FriendsPage.jsx`
- `client/src/components/overlays/InviteModal.jsx`
- `e2e/invite.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Invitar desde la lista de amigos y responder en un diálogo disponible en cualquier pantalla.

1. **`client/src/pages/friends/FriendsPage.jsx`** — en cada fila, botón "Invitar a practicar"
   habilitado sólo si el amigo y uno mismo están `available`; al enviar muestra "Esperando
   respuesta…" con cuenta regresiva hasta `expiresAt` (corregida con `serverOffsetMs`); ante
   `invite:declined` muestra "Tu invitación fue rechazada"; errores del ack traducidos.
2. **`client/src/components/overlays/InviteModal.jsx`** — overlay global (lo monta `RealtimeRoot`
   solo, por estar en `overlays/`): se suscribe a `invite:received` y muestra `role="dialog"` con
   "<nombre> te invita a practicar", cuenta regresiva, "Aceptar" y "Rechazar"; se cierra con
   `invite:expired`; ante `session:started` navega a `/sesion/<id>` (la página llega en el paso 27;
   hasta entonces la URL muestra `NotFound`).
3. **`e2e/invite.spec.js`** (`test.afterAll(closeDb)`): A y B amigos listos, dos `loginContext` en
   `/amigos`. Con B conectado el botón de A está habilitado; B activa "No disponible" → deshabilitado;
   B lo desactiva → habilitado; A invita → B ve el diálogo con el nombre de A; B "Rechazar" → A ve "Tu
   invitación fue rechazada"; A invita otra vez → B "Aceptar" → URL de ambos `/sesion/<número>`.
4. **`client/src/i18n/es.json` / `en.json`** — claves `invite.*`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** ambos amigos están disponibles **THE SYSTEM SHALL** habilitar "Invitar a practicar", y **WHEN** alguno está ocupado o desconectado **THE SYSTEM SHALL** deshabilitarlo.
2. **WHEN** A invita a B **THE SYSTEM SHALL** mostrar a B un diálogo con el nombre de A y los botones "Aceptar" y "Rechazar".
3. **WHEN** B rechaza **THE SYSTEM SHALL** mostrar a A "Tu invitación fue rechazada".
4. **WHEN** B acepta **THE SYSTEM SHALL** llevar a ambos a `/sesion/<id>`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                             # expect: exit 0
npm run db:test:prepare                  # expect: exit 0
npm run test:e2e -- e2e/invite.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 24: invites-client (E4-T2)"   # lo ejecuta el equipo, no el agente
git tag step-24-invites-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-24-invites-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 25 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-24-invites-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T3` — Motor de sesión: reloj, fases, chat y reconexión

**Depends on:** `E4-T1` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existe el motor de la sesión tándem: reloj del servidor con dos fases de idioma, chat persistido en tiempo real, gracia de reconexión, salida y cierre idempotente. El servidor es la autoridad del reloj: cada evento lleva `serverNow`. `endSession` tiene que ser idempotente (`update … where ended_at is null`), porque salida, gracia y fin programado pueden competir.

**Files**
- `server/realtime/sessions.js`
- `server/realtime/io.js`
- `server/index.js`
- `server/test/session-engine.test.js`

**Implementación**

Motor de la sesión tándem: reloj del servidor, dos fases, chat persistido, gracia de reconexión y
salida. `server/realtime/sessions.js` crece a motor completo (estado en memoria por sesión:
participantes, sockets conectados por participante, timers, `extended`, fase actual).

1. **`server/realtime/sessions.js`**
   - **Inicio** (`startSession` del paso 23): además programa
     `setTimeout(switchPhase, config.timings.phaseSwitchSec * 1000)` y
     `setTimeout(reachEnd, config.timings.sessionDurationSec * 1000)`. Fase 1: idioma
     `first_language`, `helperId` = el participante cuyo `native_language` es ese idioma.
   - **`session:join { sessionId }`** (ack): participante (si no, `NOT_PARTICIPANT`), abierta (si no,
     `SESSION_ENDED`) → une el socket a `session:<id>` y devuelve `{ ok: true, state }` con `state =
     { session, messages, serverNow }` (forma de `session` de §5, mensajes en orden).
   - **`session:message { sessionId, body }`**: zod `body` string 1–1000 tras `trim` (si no,
     `VALIDATION_ERROR`); inserta `session_messages` (`kind = 'text'`); emite `session:message {
     message }` a la sala; ack `{ ok: true, message }`.
   - **Cambio de fase**: `phase = 2`, idioma `second_language`, `helperId` = el nativo de ese idioma;
     emite `session:phase { phase: 2, language, helperId, serverNow }` a la sala.
   - **Fin programado** (`reachEnd`): termina con `'completed'` (el paso 31 le antepone la extensión).
   - **Desconexión** del último socket de un participante (lo informa `io.js`): emite al otro
     `session:partner-disconnected { userId, graceEndsAt, serverNow }` y programa
     `setTimeout(…, config.timings.reconnectGraceSec * 1000)`; al vencer termina con
     `'partner_disconnected'`. Si reconecta antes: cancela el timer, une sus sockets a la sala, le
     emite `session:state` y al otro `session:partner-reconnected { userId }`.
   - **`session:leave { sessionId }`**: termina con `'left'`.
   - **`endSession(id, reason)`** idempotente: `update tandem_sessions set ended_at = now(),
     end_reason = ? where id = ? and ended_at is null returning *`; sin fila devuelta no hace nada.
     Con fila: cancela todos los timers, `presence.setInSession(…, false)` para ambos (y notifica a
     sus amigos), emite `session:ended { sessionId, reason }`, saca los sockets de la sala y emite
     `EVENTS.SESSION_ENDED { sessionId, userIds, endReason, extended, durationSec }`.
   - Ningún `setTimeout`/`setInterval` con un número literal como demora: todo de `config.timings`.
   - **Registro de handlers:** `createSessionEngine` devuelve `{ startSession, endSession,
     registerSessionHandlers, onSocketConnected, onLastSocketDisconnected, stopAll }`.
     `registerSessionHandlers(socket)` registra **todos** los handlers `session:*` de ese socket
     (`session:join`, `session:message`, `session:leave`); los pasos 29, 31 y 34 sólo agregan handlers
     dentro de esta misma función, nunca en `io.js`.
2. **`server/realtime/io.js`** — en `connection` llama una vez `sessions.registerSessionHandlers(socket)`
   y `sessions.onSocketConnected(userId, socket)` (reconecta a quien tenga una sesión abierta); en el
   último `disconnect` llama `sessions.onLastSocketDisconnected(userId)`.
3. **`server/index.js`** — antes de `listen`: `update tandem_sessions set ended_at = now(),
   end_reason = 'partner_disconnected' where ended_at is null` (la presencia en memoria se perdió con
   el reinicio) y loguea cuántas cerró.
4. **`server/test/session-engine.test.js`** (tiempos de test: sesión 6 s, cambio a los 3 s, gracia
   2 s, ventana de extensión 2 s): timestamps de la fila coherentes con `SESSION_DURATION_SEC` y
   `first_language` = idioma que aprende el invitado; mensaje de 1000 caracteres → entregado a ambos y
   1 fila; 1001 → ack `VALIDATION_ERROR` y 0 filas nuevas; `session:phase` con el segundo idioma;
   desconexión → `session:partner-disconnected`, reconexión dentro de la gracia → `session:state` con
   los mensajes previos; sin reconexión → fin `partner_disconnected`; `session:leave` → `left` y
   ambos `available`; sin hacer nada → `session:ended` con `completed` dentro de
   `SESSION_DURATION_SEC + EXTENSION_WINDOW_SEC + 2` s desde el inicio; y una lectura de cada archivo
   de `server/realtime/` que falla si encuentra `/set(Timeout|Interval)\(\s*[^,]+,\s*\d/`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** B acepta la invitación de A **THE SYSTEM SHALL** guardar `started_at`, `phase_switch_at` igual a `started_at` más la mitad de `SESSION_DURATION_SEC` y `scheduled_end_at` igual a `started_at` más `SESSION_DURATION_SEC`, con `first_language` igual al idioma que aprende B.
2. **WHEN** un participante envía `session:message` de 1 a 1000 caracteres **THE SYSTEM SHALL** insertar una fila en `session_messages` y entregarlo a ambos participantes; **WHEN** supera 1000 caracteres **THE SYSTEM SHALL** responder el ack con `"VALIDATION_ERROR"` sin insertar nada.
3. **WHEN** pasa `phase_switch_at` **THE SYSTEM SHALL** emitir `session:phase` con el segundo idioma a ambos participantes.
4. **WHEN** se cae el último socket de un participante **THE SYSTEM SHALL** emitir `session:partner-disconnected` con `graceEndsAt` al otro; **WHEN** reconecta dentro de `RECONNECT_GRACE_SEC` **THE SYSTEM SHALL** enviarle `session:state` con todos los mensajes y los timestamps del servidor; si no, SHALL terminar la sesión con `end_reason = 'partner_disconnected'`.
5. **WHEN** un participante emite `session:leave` **THE SYSTEM SHALL** terminar la sesión con `end_reason = 'left'`, fijar `ended_at` y volver a informar a ambos como `available` si siguen conectados y no marcaron No disponible.
6. **WHEN** pasa `scheduled_end_at` sin extensión **THE SYSTEM SHALL** terminar la sesión con `end_reason = 'completed'` dentro de `SESSION_DURATION_SEC + EXTENSION_WINDOW_SEC + 2` segundos desde `started_at`, y ningún archivo de `server/realtime/` SHALL llamar a `setTimeout` o `setInterval` con un número literal como demora.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                     # expect: exit 0
npm run build && npm run smoke                   # expect: exit 0 (index.js cierra sesiones huérfanas y arranca)
npm run db:test:prepare                          # expect: exit 0
npm test -- server/test/session-engine.test.js   # expect: exit 0, 0 failed
npm test                                         # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 25: session-engine (E4-T3)"   # lo ejecuta el equipo, no el agente
git tag step-25-session-engine   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-25-session-engine   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 26 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-25-session-engine
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T4` — API de lectura de sesiones e historial

**Depends on:** `E4-T3` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen la lectura HTTP de una sesión para sus participantes y el historial de sesiones terminadas con un amigo. Un recurso ajeno responde 404, nunca el recurso ni un 403 que confirme que existe.

**Files**
- `server/sessions/routes.js`
- `server/app.js`
- `server/test/sessions-api.test.js`

**Implementación**

Lectura HTTP de sesiones (para recargar la página y para el historial).

1. **`server/sessions/routes.js`** — `createSessionsRouter()` con `requireOnboarded`:
   - `GET /api/sessions/:id`: sólo participantes (cualquier otro → 404 `NOT_FOUND`) → `{ session,
     messages }` con mensajes en orden de creación y `senderName` (el `display_name` actual del
     autor).
   - `GET /api/friends/:userId/sessions`: si no hay match entre ambos (vigente o deshecho) → 404;
     si no, sesiones con `ended_at` no nulo entre los dos, de la más nueva a la más vieja, cada una
     con `durationSec` y sus mensajes.
2. **`server/app.js`** monta el router.
3. **`server/test/sessions-api.test.js`**: sesión con 3 mensajes (insertados por SQL) → el
   participante la recibe con los 3 en orden y `senderName`; un tercero logueado → 404; historial
   entre amigos con una sesión terminada y otra abierta → sólo la terminada; entre dos usuarios sin
   match → 404.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un participante pide `GET /api/sessions/:id` **THE SYSTEM SHALL** devolver la sesión y sus mensajes en orden con `senderName`, y SHALL responder 404 a cualquier otro usuario.
2. **WHEN** un usuario pide `GET /api/friends/:userId/sessions` de alguien con quien tiene match **THE SYSTEM SHALL** devolver sólo las sesiones terminadas entre ambos, de la más nueva a la más vieja, con sus mensajes.
3. **WHEN** no hay match entre los dos usuarios **THE SYSTEM SHALL** responder 404 a `GET /api/friends/:userId/sessions`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                   # expect: exit 0
npm run db:test:prepare                        # expect: exit 0
npm test -- server/test/sessions-api.test.js   # expect: exit 0, 0 failed
npm test                                       # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 26: sessions-api (E4-T4)"   # lo ejecuta el equipo, no el agente
git tag step-26-sessions-api   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-26-sessions-api   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 27 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-26-sessions-api
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T5` — Pantalla de la sesión tándem

**Depends on:** `E4-T4`, `E4-T2` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existe la pantalla de la sesión con banner de idioma, cuenta regresiva del servidor, chat, aviso de desconexión, salida y pantalla final. La cuenta regresiva se calcula desde los timestamps de la fila y `serverOffsetMs`; el intervalo de 250 ms es sólo de refresco de UI.

**Files**
- `client/src/pages/session/SessionPage.jsx`
- `e2e/session.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Pantalla de la sesión tándem.

1. **`client/src/pages/session/SessionPage.jsx`** — `route = { path: "/sesion/:id", layout:
   "bare", guard: "onboarded" }`. `session:join` al montar y al reconectar el socket; el estado de la página se
   llama `state` y tiene exactamente la forma de `session:state` de §5: `state = { session, messages,
   serverNow }` (se reemplaza con cada `session:state` y se actualiza con `session:message` y
   `session:phase`); el usuario actual es `const me = useMe().data` (de `client/src/lib/api.js`), de
   modo que `state.session.helperId === me.id` dice si uno es el helper (lo usa el paso 30); encabezado con
   `data-testid="session-language"` + `data-language` (bandera y nombre del idioma activo) y
   `data-testid="session-countdown"` en `MM:SS` calculado desde `phaseSwitchAt` / `scheduledEndAt`
   y `serverOffsetMs` (refresco de UI cada 250 ms); lista de mensajes (`data-testid="message"`,
   `data-kind`), propios a la derecha en `bg-primary-strong text-on-primary`, ajenos a la izquierda
   en `bg-surface border`; campo con label "Mensaje" (contador 1000) y botón "Enviar"; "Salir" con
   confirmación; aviso `data-testid="partner-disconnected"` con la cuenta de la gracia; pantalla
   final `data-testid="session-ended"` + `data-reason` con "Volver a Amigos".
2. **`e2e/session.spec.js`** (tiempos E2E: sesión 20 s, cambio a los 10 s, gracia 8 s;
   `test.afterAll(closeDb)`): A (es→en) invita a B (en→es) desde `/amigos`, B acepta, ambos en
   `/sesion/<id>`; el banner de ambos tiene `data-language="es"` (lo que aprende B) y la cuenta
   regresiva coincide con `/^\d\d:\d\d$/`; A envía "Hola, ¿cómo estás?" y B lo ve; tras el cambio de
   fase el banner pasa a `data-language="en"`; B recarga y vuelve a ver el mensaje; A pulsa "Salir"
   → ambos ven `session-ended` con `data-reason="left"`.
3. **`client/src/i18n/es.json` / `en.json`** — claves `session.*`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** B acepta la invitación de A **THE SYSTEM SHALL** mostrar a ambos el banner `session-language` con `data-language` igual al idioma que aprende B y la cuenta regresiva en formato `MM:SS`.
2. **WHEN** A envía "Hola, ¿cómo estás?" **THE SYSTEM SHALL** mostrarlo a B sin recargar.
3. **WHEN** pasa la mitad de la sesión **THE SYSTEM SHALL** cambiar `data-language` al otro idioma en ambos.
4. **WHEN** B recarga la página dentro de la gracia de reconexión **THE SYSTEM SHALL** volver a mostrarle el mensaje anterior.
5. **WHEN** A pulsa "Salir" **THE SYSTEM SHALL** mostrar a ambos `session-ended` con `data-reason="left"`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                              # expect: exit 0
npm run db:test:prepare                   # expect: exit 0
npm run test:e2e -- e2e/session.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 27: session-client (E4-T5)"   # lo ejecuta el equipo, no el agente
git tag step-27-session-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-27-session-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 28 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-27-session-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T6` — Perfil del amigo con historial de sesiones

**Depends on:** `E4-T5` · **Priority:** p1 — metadato para recortes de alcance, no un orden de ejecución

Existe el perfil de un amigo con el historial de sesiones pasadas en sólo lectura. Una conversación nueva siempre requiere una invitación nueva: el historial es de sólo lectura.

**Files**
- `client/src/pages/friends/FriendProfilePage.jsx`
- `client/src/pages/friends/FriendsPage.jsx`
- `e2e/friend-history.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Perfil de un amigo con el historial de sesiones en sólo lectura.

1. **`client/src/pages/friends/FriendProfilePage.jsx`** — `route = { path: "/amigos/:userId",
   layout: "app", guard: "onboarded" }`. `h1` con el nombre del amigo; lista de sesiones pasadas
   (fecha local, duración `MM:SS`, mensajes en burbujas) **sin** campo para escribir; vacío "Todavía
   no practicaron juntos."; error con "Reintentar".
2. **`client/src/pages/friends/FriendsPage.jsx`** — el nombre de cada fila es un link a
   `/amigos/<id>`.
3. **`e2e/friend-history.spec.js`** (`test.afterAll(closeDb)`): A y B amigos con una sesión terminada
   y 2 mensajes insertados con `db`; A en `/amigos` pulsa el nombre de B → URL `/amigos/<B>` → ve los
   2 mensajes y ningún `textbox` "Mensaje"; con C (amigo sin sesiones) → "Todavía no practicaron
   juntos.".
4. **`client/src/i18n/es.json` / `en.json`** — claves `history.*`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un usuario pulsa el nombre de un amigo en `/amigos` **THE SYSTEM SHALL** llevarlo a `/amigos/<id>`.
2. **WHEN** el amigo tiene una sesión terminada con mensajes **THE SYSTEM SHALL** mostrar esos mensajes sin ningún campo para escribir.
3. **WHEN** no practicaron juntos **THE SYSTEM SHALL** mostrar "Todavía no practicaron juntos.".

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                     # expect: exit 0
npm run db:test:prepare                          # expect: exit 0
npm run test:e2e -- e2e/friend-history.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 28: friend-history-client (E4-T6)"   # lo ejecuta el equipo, no el agente
git tag step-28-friend-history-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-28-friend-history-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 29 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-28-friend-history-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T7` — Sugerencias para el nativo del idioma activo

**Depends on:** `E4-T3`, `E2-T5` · **Priority:** p1 — metadato para recortes de alcance, no un orden de ejecución

Existen las sugerencias de conversación que recibe sólo el nativo del idioma activo, elegidas por interés compartido y nivel del compañero, sin repetir por par, con pedido manual e inactividad. La consulta de selección es literal; los intereses compartidos se calculan en SQL con `intersect`, no pasando arrays como binding (knex expande arrays en listas). Las sugerencias van a la sala personal del helper, nunca a la de la sesión.

**Files**
- `server/realtime/suggestions.js`
- `server/realtime/sessions.js`
- `server/test/suggestions.test.js`

**Implementación**

Sugerencias de conversación, sólo para el nativo del idioma activo.

1. **`server/realtime/suggestions.js`** — `export async function pickQuestion({ matchId, language,
   level, helperId, learnerId })` con esta consulta (bindings con nombre):

```sql
select q.id, q.text, q.level, i.key as interest_key, max(s.created_at) as last_used_at
from topic_questions q
join interests i on i.id = q.interest_id
left join session_suggestions s on s.question_id = q.id and s.match_id = :matchId
where q.language = :language
  and q.level = :level
  and q.interest_id in (
    select interest_id from user_interests where user_id = :helperId
    intersect
    select interest_id from user_interests where user_id = :learnerId
  )
group by q.id, i.key
order by max(s.created_at) asc nulls first, random()
limit 1
```

   Primero las nunca usadas por ese par (en orden aleatorio); agotadas, la de uso más viejo. Si el
   par ya no comparte intereses, repite la consulta con los intereses del aprendiz; si tampoco hay,
   cualquier pregunta de ese idioma y nivel.
   `export async function suggest(engineSession)`: idioma activo, helper = nativo de ese idioma,
   learner = el otro, `level` = `users.level` del learner → `pickQuestion` → inserta
   `session_suggestions` → emite `session:suggestion { sessionId, question: { id, text, interestKey,
   level }, language }` **sólo** a `user:<helperId>`.
2. **`server/realtime/sessions.js`** — sugerencia automática al iniciar y al cambiar de fase; timer
   de inactividad `config.timings.suggestionIdleSec * 1000` que se reinicia con cada mensaje y al
   vencer sugiere y se reprograma; handler `session:suggest { sessionId }` (agregado dentro de
   `registerSessionHandlers` del paso 25; `io.js` no cambia): participante, abierta, sólo el helper actual (si no, ack `NOT_HELPER`) → sugiere → ack `{ ok: true }`. `endSession`
   cancela el timer de inactividad.
3. **`server/test/suggestions.test.js`**: `pickQuestion` sobre la base de test con el contenido
   sembrado (sólo idioma, nivel e intereses compartidos correctos; con todas las del filtro usadas
   por el par devuelve la de `created_at` más viejo; nunca repite mientras queden sin usar, pidiendo
   tantas como existan en el filtro y comparando ids); con sockets: al iniciar la sesión el helper
   recibe `session:suggestion` y el aprendiz no (espera de 1 s sin evento); al cambiar de fase lo
   recibe el otro; sin mensajes durante `SUGGESTION_IDLE_SEC` llega otra; `session:suggest` del
   aprendiz → ack `NOT_HELPER`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** una sesión empieza y **WHEN** cambia de fase **THE SYSTEM SHALL** emitir un `session:suggestion` sólo al helper (el nativo del idioma activo) y nada al aprendiz.
2. **WHEN** se elige una sugerencia **THE SYSTEM SHALL** tomar una fila de `topic_questions` del idioma activo, del `users.level` del aprendiz y de un interés que ambos participantes comparten.
3. **WHEN** al par le quedan preguntas sin usar en ese filtro **THE SYSTEM SHALL** no repetir ninguna pregunta ya registrada en `session_suggestions` para ese `match_id`, y **WHEN** están todas usadas **THE SYSTEM SHALL** devolver la de uso más antiguo.
4. **WHEN** no se envía ningún mensaje durante `SUGGESTION_IDLE_SEC` **THE SYSTEM SHALL** emitir una nueva sugerencia al helper.
5. **WHEN** el aprendiz emite `session:suggest` **THE SYSTEM SHALL** responder el ack con `ok: false` y código `"NOT_HELPER"`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                  # expect: exit 0
npm run db:test:prepare                       # expect: exit 0
npm test -- server/test/suggestions.test.js   # expect: exit 0, 0 failed
npm test                                      # expect: exit 0, 0 failed (incluye session-engine.test.js)
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 29: suggestions-server (E4-T7)"   # lo ejecuta el equipo, no el agente
git tag step-29-suggestions-server   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-29-suggestions-server   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 30 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-29-suggestions-server
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T8` — Tarjeta de sugerencias en la sesión

**Depends on:** `E4-T7`, `E4-T5` · **Priority:** p1 — metadato para recortes de alcance, no un orden de ejecución

Existe la tarjeta de sugerencias visible sólo para el helper, con el botón para pedir otra. La tarjeta depende de `helperId` del estado de la sesión, que cambia con `session:phase`; no la decidas por el idioma de la UI.

**Files**
- `client/src/pages/session/SessionPage.jsx`
- `client/src/pages/session/SuggestionCard.jsx`
- `e2e/suggestions.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Tarjeta de sugerencias en la sesión, en su propio componente.

1. **`client/src/pages/session/SuggestionCard.jsx`** — subcomponente (no exporta `route`):
   `data-testid="suggestion"` con el texto y el interés de la última `session:suggestion`, y el
   botón "Sugerime algo" que emite `session:suggest`; recibe `sessionId` y `isHelper`, y no renderiza
   nada si `isHelper` es `false`. Se limpia al llegar `session:phase` hasta la nueva sugerencia.
2. **`client/src/pages/session/SessionPage.jsx`** — renderiza `<SuggestionCard sessionId={id}
   isHelper={state.session.helperId === me.id} />` bajo el encabezado.
3. **`e2e/suggestions.spec.js`** (sesión de 20 s, cambio a los 10 s; `test.afterAll(closeDb)`): A
   (es→en) invita a B (en→es) y B acepta; en la primera mitad (idioma `es`, nativo A) A ve
   `suggestion` y B no; A pulsa "Sugerime algo" → el texto de la tarjeta cambia; tras el cambio de
   fase B ve `suggestion` y A no.
4. **`client/src/i18n/es.json` / `en.json`** — claves `suggestion.*` ("Sugerime algo" / "Suggest
   something").

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** empieza una sesión **THE SYSTEM SHALL** mostrar la tarjeta `suggestion` sólo al nativo del idioma activo y no al aprendiz.
2. **WHEN** el helper pulsa "Sugerime algo" **THE SYSTEM SHALL** reemplazar el texto de la tarjeta por otra pregunta.
3. **WHEN** cambia la fase **THE SYSTEM SHALL** mostrar la tarjeta al nuevo helper y ocultarla al anterior.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                  # expect: exit 0
npm run db:test:prepare                       # expect: exit 0
npm run test:e2e -- e2e/suggestions.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 30: suggestions-client (E4-T8)"   # lo ejecuta el equipo, no el agente
git tag step-30-suggestions-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-30-suggestions-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 31 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-30-suggestions-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T9` — Extensión de la sesión por acuerdo mutuo

**Depends on:** `E4-T7` · **Priority:** p1 — metadato para recortes de alcance, no un orden de ejecución

Existe la extensión de la sesión: al llegar el fin con ambos conectados se pregunta a los dos y, si ambos aceptan, la sesión sigue sin límite. El criterio de fin del paso 25 ya cuenta la ventana de extensión (`SESSION_DURATION_SEC + EXTENSION_WINDOW_SEC + 2`), así que agregar el prompt no rompe ese test.

**Files**
- `server/realtime/sessions.js`
- `server/test/extension.test.js`

**Implementación**

Extensión de la sesión por acuerdo mutuo.

1. **`server/realtime/sessions.js`** — `reachEnd` ahora: si los dos participantes tienen al menos un
   socket conectado, emite `session:extend-prompt { sessionId, deadline, serverNow }` con
   `deadline = Date.now() + config.timings.extensionWindowSec * 1000` y programa el vencimiento con
   ese mismo valor; si no, termina con `'completed'`. Handler `session:extend-response { sessionId,
   accept }` (agregado dentro de `registerSessionHandlers` del paso 25; `io.js` no cambia): participante y prompt abierto (si no, `SESSION_ENDED`). `accept: false` → termina
   `'completed'`. Cuando los dos aceptaron → `update tandem_sessions set extended = true where id = ?
   and ended_at is null`, cancela el vencimiento y emite `session:extended { sessionId }`; desde ahí
   no hay timer de fin (termina sólo con `session:leave` o con la gracia de desconexión). Vencimiento
   sin ambas respuestas → `'completed'`. En sesión extendida la fase queda en el segundo idioma y el
   helper puede seguir pidiendo sugerencias.
2. **`server/test/extension.test.js`** (ventana de extensión 2 s en tests): al llegar el fin con
   ambos conectados los dos reciben `session:extend-prompt`; ambos aceptan → `session:extended`,
   `extended = true` y nada termina la sesión durante 3 s más; uno rechaza → `completed`; nadie
   responde → `completed`; con uno desconectado al llegar el fin no hay prompt.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** llega `scheduled_end_at` con ambos participantes conectados **THE SYSTEM SHALL** emitir a los dos `session:extend-prompt` con un `deadline` `EXTENSION_WINDOW_SEC` segundos más tarde.
2. **WHEN** ambos aceptan antes del `deadline` **THE SYSTEM SHALL** fijar `extended = true`, emitir `session:extended` y mantener la sesión abierta sin temporizador de fin.
3. **WHEN** alguno rechaza o vence el `deadline` **THE SYSTEM SHALL** terminar la sesión con `end_reason = 'completed'`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                # expect: exit 0
npm run db:test:prepare                     # expect: exit 0
npm test -- server/test/extension.test.js   # expect: exit 0, 0 failed
npm test                                    # expect: exit 0, 0 failed (session-engine.test.js sigue en verde con la ventana de extensión)
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 31: extension-server (E4-T9)"   # lo ejecuta el equipo, no el agente
git tag step-31-extension-server   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-31-extension-server   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 32 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-31-extension-server
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T10` — API de notas de voz en sesiones extendidas

**Depends on:** `E4-T9`, `E4-T4`, `E2-T1` · **Priority:** p1 — metadato para recortes de alcance, no un orden de ejecución

Existen la subida y la descarga de notas de voz, permitidas sólo en sesiones extendidas y sólo a sus participantes. Compará siempre el tipo de audio sin los parámetros `;codecs=` (Safari graba `audio/mp4`). Los archivos se sirven sólo por la ruta con guarda, nunca con `express.static`.

**Files**
- `server/lib/uploads.js`
- `server/sessions/routes.js`
- `server/test/voice.test.js`

**Implementación**

Notas de voz por HTTP, sólo en sesiones extendidas.

1. **`server/lib/uploads.js`** — `voiceUpload` (`multer` en memoria, campo `audio`, `fileSize`
   `config.uploads.maxBytes`, mismos mapeos de error 413/422) y `audioExtension(mime)`: con el tipo
   sin parámetros (`file.mimetype.split(";")[0]`) `audio/webm` → `webm`, `audio/ogg` → `ogg`,
   `audio/mp4` → `m4a`; cualquier otro → `null`.
2. **`server/sessions/routes.js`**:
   - `POST /api/sessions/:id/voice`: participante (si no, 403 `FORBIDDEN`); sesión con `extended =
     true` y `ended_at` null (si no, 403 `VOICE_LOCKED`); `audioExtension` null → 415
     `UNSUPPORTED_MEDIA`; `durationMs` entero 1–`config.uploads.maxVoiceMs` (si no, 422); guarda con
     `saveUpload("voice", …)`, inserta `session_messages` (`kind = 'voice'`, `audio_path`,
     `audio_mime`, `audio_duration_ms`) y emite `session:message { message }` a la sala con
     `req.app.locals.realtime.io.to("session:<id>")`. 201 `{ data: { message } }`.
   - `GET /api/sessions/:id/voice/:messageId`: participante (si no, 403 `FORBIDDEN`) →
     `res.type(audio_mime).sendFile(absoluto)`; mensaje inexistente → 404.
3. **`server/test/voice.test.js`** (sesión extendida preparada por SQL; servidor con
   `startRealtimeServer()`): `audio/webm` de 1 KB con `durationMs: 1500` → 201, 1 fila `voice` y
   `session:message` en los sockets de ambos; `GET` del audio → 200 al participante y 403 a un
   tercero logueado; sesión no extendida → 403 `VOICE_LOCKED`; `audio/wav` → 415; 2 MB + 1 byte →
   413; `durationMs: 60001` → 422; ningún archivo nuevo en `UPLOAD_DIR/voice` tras los rechazos.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un participante sube `POST /api/sessions/:id/voice` con `audio/webm`, `audio/ogg` o `audio/mp4`, de 2 MB o menos y `durationMs` de 60000 o menos, en una sesión extendida y abierta **THE SYSTEM SHALL** responder 201, guardar un mensaje `kind = 'voice'` y emitirlo a ambos.
2. **WHEN** se pide el audio de esa nota **THE SYSTEM SHALL** responder 200 a los participantes y 403 a cualquier otro usuario.
3. **WHEN** la sesión no está extendida, o el archivo es de otro tipo, supera 2 MB o dura más de 60 s **THE SYSTEM SHALL** responder 403 `"VOICE_LOCKED"`, 415 `"UNSUPPORTED_MEDIA"`, 413 `"PAYLOAD_TOO_LARGE"` o 422 `"VALIDATION_ERROR"` respectivamente, sin guardar nada.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                            # expect: exit 0
npm run db:test:prepare                 # expect: exit 0
npm test -- server/test/voice.test.js   # expect: exit 0, 0 failed
npm test                                # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 32: voice-api (E4-T10)"   # lo ejecuta el equipo, no el agente
git tag step-32-voice-api   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-32-voice-api   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 33 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-32-voice-api
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T11` — Extensión y notas de voz en la pantalla de sesión

**Depends on:** `E4-T10`, `E4-T8` · **Priority:** p1 — metadato para recortes de alcance, no un orden de ejecución

Existen el diálogo de extensión y la grabación y reproducción de notas de voz en la pantalla de sesión. Detectá el `mimeType` con `MediaRecorder.isTypeSupported`. El E2E sube la nota con `page.request.post` multipart para no depender de un micrófono real.

**Files**
- `client/src/pages/session/ExtendModal.jsx`
- `client/src/pages/session/SessionPage.jsx`
- `client/src/pages/session/VoiceRecorder.jsx`
- `e2e/extension.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Extensión y notas de voz en la pantalla de sesión.

1. **`client/src/pages/session/ExtendModal.jsx`** — subcomponente (sin `route`): `role="dialog"`
   "¿Extender la sesión?" con cuenta regresiva hasta `deadline` (corregida con `serverOffsetMs`),
   botones "Extender" y "Terminar" que emiten `session:extend-response`; tras aceptar muestra
   "Esperando a tu compañero…"; foco atrapado y Escape equivale a "Terminar".
1b. **`client/src/pages/session/SessionPage.jsx`** — abre `ExtendModal` ante
   `session:extend-prompt`, lo cierra con `session:extended` o `session:ended`, muestra
   `VoiceRecorder` sólo con `extended: true`, y los mensajes `kind = 'voice'` como
   `<audio controls src="/api/sessions/<id>/voice/<messageId>">`.
2. **`client/src/pages/session/VoiceRecorder.jsx`** — visible sólo con `extended: true`: botón
   "Grabar nota de voz" que pide el micrófono, elige el primer `MediaRecorder.isTypeSupported` de
   `audio/webm;codecs=opus`, `audio/ogg;codecs=opus`, `audio/mp4` (Safari), corta a los 60 s, muestra
   la duración y sube con `FormData` (`audio`, `durationMs`) a `POST /api/sessions/:id/voice` con el
   header `X-Tandem-Client: 1`. Sin `MediaRecorder` el botón no aparece y se lee "Tu navegador no
   permite grabar audio". No exporta `route` (es un subcomponente).
3. **`e2e/extension.spec.js`** (sesión de 20 s, ventana de 15 s; `test.afterAll(closeDb)`): A y B en
   sesión; antes del fin no existe el botón "Grabar nota de voz"; aparece el diálogo "¿Extender la
   sesión?" en ambos; los dos pulsan "Extender"; aparece "Grabar nota de voz" en ambos; A sube una nota
   con `page.request.post("/api/sessions/<id>/voice", { multipart: { audio: { name: "nota.webm",
   mimeType: "audio/webm", buffer: Buffer.from("nota-de-prueba") }, durationMs: "1500" }, headers: {
   "X-Tandem-Client": "1" } })` → 201; ambos ven `[data-testid="message"][data-kind="voice"] audio`.
4. **`client/src/i18n/es.json` / `en.json`** — claves `extension.*` y `voice.*`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** corre `e2e/extension.spec.js` con dos contextos **THE SYSTEM SHALL** mostrar el botón "Grabar nota de voz" sólo después de que ambos pulsan "Extender" en el diálogo "¿Extender la sesión?".
2. **WHEN** un participante sube una nota de voz en la sesión extendida **THE SYSTEM SHALL** mostrarla como elemento `<audio>` a los dos sin recargar.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                # expect: exit 0
npm run db:test:prepare                     # expect: exit 0
npm run test:e2e -- e2e/extension.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 33: extension-voice-client (E4-T11)"   # lo ejecuta el equipo, no el agente
git tag step-33-extension-voice-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-33-extension-voice-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 34 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-33-extension-voice-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T12` — Videollamada: migración, propuesta y señalización

**Depends on:** `E4-T9` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen la tabla `video_calls` (migración 002, con el nuevo motivo de reporte), la propuesta de videollamada con vencimiento y límite, y la señalización WebRTC por Socket.IO sólo entre los dos participantes de una sesión activa. El servidor sólo reenvía señalización: nunca recibe ni guarda audio o video. `server/calls/config.js` es la única excepción a "sólo `server/config.js` lee `process.env`", porque `server/config.js` es literal del paso 1. Los handlers `call:*` se registran dentro de `registerSessionHandlers`, así `io.js` no cambia. El estado de la llamada vive en `video_calls`; la memoria sólo guarda timers, así `endBetween` y la limpieza de arranque funcionan con filas que nunca pasaron por este proceso.

**Files**
- `db/migrations/002_video_calls.js`
- `server/calls/config.js`
- `server/realtime/calls.js`
- `server/realtime/sessions.js`
- `server/test/video-calls.test.js`

**Implementación**

Videollamada 1:1 dentro de una sesión tándem activa: metadatos en Postgres, propuesta con
vencimiento y señalización WebRTC por el Socket.IO existente. El servidor nunca recibe ni guarda
audio o video: sólo reenvía mensajes de señalización al otro participante.

1. **`db/migrations/002_video_calls.js`** — migración nueva escrita a mano (la `001` no se toca):
   tabla `video_calls` y el motivo de reporte `recorded_without_consent` agregado a la restricción
   `reports_reason_check`. Contenido literal (idéntico al bloque `002` de §4 *Schema* del blueprint):

```js
// db/migrations/002_video_calls.js — videollamadas (sólo metadatos) y motivo de reporte nuevo
const UP = `
CREATE TABLE video_calls (
  id bigserial PRIMARY KEY,
  session_id bigint NOT NULL REFERENCES tandem_sessions(id) ON DELETE CASCADE,
  proposer_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'ended', 'rejected', 'expired', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  ended_at timestamptz,
  end_reason text
    CHECK (end_reason IN ('hangup', 'session_ended', 'reported', 'disconnected', 'failed'))
);
CREATE INDEX video_calls_session_idx ON video_calls (session_id, created_at);
CREATE UNIQUE INDEX video_calls_one_open_per_session ON video_calls (session_id)
  WHERE status IN ('pending', 'active');

ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_reason_check;
ALTER TABLE reports ADD CONSTRAINT reports_reason_check CHECK (
  reason IN ('spam', 'harassment', 'inappropriate', 'underage', 'other', 'recorded_without_consent')
);
`;

const DOWN = `
DROP TABLE IF EXISTS video_calls;
ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_reason_check;
ALTER TABLE reports ADD CONSTRAINT reports_reason_check CHECK (
  reason IN ('spam', 'harassment', 'inappropriate', 'underage', 'other')
);
`;

export async function up(knex) {
  await knex.raw(UP);
}

export async function down(knex) {
  await knex.raw(DOWN);
}
```
2. **`server/calls/config.js`** — configuración de videollamadas. `server/config.js` es literal del
   paso 1 y no se edita, así que este módulo es la **única** excepción a "sólo `config.js` lee
   `process.env`": importa `{ config }` de `../config.js` (eso ya cargó `.env`) y valida con zod
   `CLOUDFLARE_TURN_KEY_ID` y `CLOUDFLARE_TURN_API_TOKEN` (texto opcional, vacío → `undefined`) y
   `VIDEO_INVITE_TTL_SEC` (entero positivo, default 30). Exporta:

```js
export const videoConfig = {
  turnKeyId: env.CLOUDFLARE_TURN_KEY_ID,
  turnApiToken: env.CLOUDFLARE_TURN_API_TOKEN,
  turnCredentialTtlSec: 86400,
  iceCacheMs: 60 * 60 * 1000,
  stunOnly: [{ urls: "stun:stun.cloudflare.com:3478" }],
  inviteTtlSec: env.VIDEO_INVITE_TTL_SEC,
  proposalCooldownSec: 10,
};
```

   En producción (`config.isProduction`), si falta alguna de las dos variables de Cloudflare, lanza
   `Error("Falta CLOUDFLARE_TURN_KEY_ID / CLOUDFLARE_TURN_API_TOKEN en producción")` nombrando las
   que faltan. Nunca loguea el token.
3. **`server/realtime/calls.js`** — `export function createCallEngine({ io, getOpenSession })`
   (`getOpenSession(sessionId)` lo provee el motor de sesión y devuelve la sesión abierta en memoria
   o `null`; usa `db` de `../db.js`). Estado en memoria: sólo el timer de vencimiento por llamada y la
   hora de la última propuesta por sesión (la llamada abierta se lee siempre de `video_calls`). Handlers (todos con zod y ack `{ ok, error: { code } }`; quien envía tiene
   que ser participante de esa sesión abierta, si no `NOT_PARTICIPANT`; sesión terminada →
   `SESSION_ENDED`):
   - `call:propose { sessionId }`: ya hay una llamada pendiente o activa → `CALL_BUSY`; última
     propuesta de esa sesión hace menos de `videoConfig.proposalCooldownSec` s → `CALL_RATE_LIMITED`.
     Si no: inserta `video_calls` (`status = 'pending'`), programa
     `setTimeout(expire, videoConfig.inviteTtlSec * 1000)`, emite `call:proposed { callId, sessionId,
     from, expiresAt, serverNow }` **sólo** a `user:<otro>` y responde `{ ok: true, callId, expiresAt }`.
   - `call:respond { callId, accept }`: sólo el otro participante y sólo si está `pending` (si no,
     `CALL_NOT_FOUND`). `accept: false` → `rejected`, emite `call:rejected { callId }` a quien propuso.
     `accept: true` → `active`, `started_at = now()`, emite `call:accepted { callId }` a ambos. Quien
     propuso **no** crea la oferta todavía: espera `call:ready` (ver abajo).
   - `call:ready { callId }`: sólo del participante que **no** propuso y sólo en llamada `active`; se
     reenvía **únicamente** a `user:<quien propuso>`. Es la señal de que el invitado ya tiene medios,
     servidores ICE, `RTCPeerConnection` y handlers `call:offer`/`call:ice` registrados, así que la
     oferta nunca llega antes de que haya quién la reciba (handshake determinístico del paso 36).
   - `call:cancel { callId }`: sólo quien propuso, sólo `pending` → `cancelled`, emite
     `call:cancelled { callId }` al otro.
   - `call:offer { callId, sdp }`, `call:answer { callId, sdp }` (`sdp` string ≤ 100 000) y
     `call:ice { callId, candidate }` (objeto con `candidate` string ≤ 2 000): sólo en llamada
     `active` y sólo de un participante; se reenvían **únicamente** a `user:<otro participante>`.
   - `call:hangup { callId, reason? }` (`reason` sólo `"failed"` o ausente → `"hangup"`): termina.
   - Vencimiento: `expired`, emite `call:expired { callId }` a los dos.
   - **La base es la fuente de verdad de qué llamada está abierta.** El estado en memoria guarda
     **sólo timers** (vencimiento de la propuesta) y la hora de la última propuesta por sesión; nunca
     el estado de la llamada. `CALL_BUSY`, los chequeos de `pending`/`active` y los cierres leen
     `video_calls`.
   - `endCall(callId, reason)` idempotente (`update video_calls set status = 'ended', ended_at =
     now(), end_reason = ? where id = ? and status = 'active'`; las pendientes pasan a `cancelled`),
     limpia el timer de esa llamada **si existe** (`clearTimeout` y lo borra del mapa) y emite
     `call:ended { callId, reason }` a ambos participantes (los saca de la fila de `tandem_sessions`).
     `endForSession(sessionId)` usa `'session_ended'`; `onLastSocketDisconnected(userId)` termina con
     `'disconnected'`.
   - `endBetween(userA, userB, reason)` (async; lo usa el reporte, paso 38, con `'reported'`) es una
     **consulta a la base**, no una búsqueda en memoria:

```sql
select vc.id from video_calls vc
join tandem_sessions s on s.id = vc.session_id
where vc.status in ('pending', 'active') and s.ended_at is null
  and ((s.inviter_id = ? and s.invitee_id = ?) or (s.inviter_id = ? and s.invitee_id = ?))
```

     y por cada id llama `endCall(id, reason)` (que emite `call:ended`). Por eso funciona igual con una
     fila que insertó otro proceso o un test por SQL sin pasar por `call:propose`; si no hay fila, no
     hace nada.
   - **Limpieza de arranque** (las llamadas no sobreviven a un reinicio, igual que las sesiones del
     paso 25): `createCallEngine` ejecuta al crearse `update video_calls set status = 'ended',
     ended_at = now(), end_reason = 'session_ended' where status in ('pending', 'active')` y expone esa
     promesa como `calls.ready` (un rechazo se captura con `.catch` y se registra con
     `console.error`). Vive acá y no en `server/index.js` del paso 25 porque la tabla recién existe
     desde la migración `002` de este paso.
   - Ningún número literal como demora de `setTimeout`/`setInterval` (el test del paso 25 lo revisa).
   - `calls.stopAll()` limpia todos los timers de vencimiento; `sessions.stopAll` lo llama, así que
     `server.close()` no deja timers armados.
4. **`server/realtime/sessions.js`** — `createSessionEngine` crea `const calls =
   createCallEngine({ io, getOpenSession })`, registra los handlers `call:*` dentro de
   `registerSessionHandlers(socket)` (como los pasos 29 y 31: `io.js` no cambia), llama
   `calls.endForSession(id)` dentro de `endSession` y `calls.onLastSocketDisconnected(userId)` dentro
   de `onLastSocketDisconnected`, y expone `calls` en el objeto que devuelve (queda accesible como
   `app.locals.realtime.sessions.calls`).
5. **`server/test/video-calls.test.js`** — primera instrucción `vi.hoisted(() => {
   process.env.VIDEO_INVITE_TTL_SEC = "2"; })` (excepción documentada: `vitest.config.js` es un
   archivo congelado del workspace y este es el único tiempo de test que no está ahí). En `beforeEach`,
   en este orden: `await resetUserData()`, `server = await startRealtimeServer()` y **`await
   server.app.locals.realtime.sessions.calls.ready`** (la limpieza de arranque termina antes de que
   cualquier caso inserte filas por SQL); en `afterEach`, `await server.close()`. Cada caso abre su propia sesión entre A y B con
   `app.locals.realtime.sessions.startSession(...)` (los tiempos de test cierran una sesión a los 6 s): propuesta → B recibe `call:proposed` y A
   no; un tercero logueado que emite `call:propose` o `call:offer` con ese `sessionId`/`callId` →
   `NOT_PARTICIPANT` y nadie recibe nada; segunda propuesta con una pendiente → `CALL_BUSY`; sin
   respuesta en 2 s → `call:expired` en ambos y fila `expired`; nueva propuesta antes de 10 s de la
   anterior → `CALL_RATE_LIMITED`; aceptación → fila `active` con `started_at`, `call:accepted` en
   ambos; `call:ready` de B (el invitado) llega a A y no vuelve a B, y `call:ready` emitido por A (quien
   propuso) o por un tercero no llega a nadie; `call:offer`/`call:answer`/`call:ice` de A llegan a B y
   no vuelven a A; `call:hangup` →
   fila `ended` con `end_reason = 'hangup'` y `call:ended` en ambos; con llamada activa,
   `session:leave` → fila `ended` con `'session_ended'`; rechazo → `rejected`; cancelación → `cancelled`.
   `endBetween` sobre una fila **insertada por SQL** (las filas se insertan después del `await
   server.app.locals.realtime.sessions.calls.ready` del `beforeEach`, así la limpieza de arranque no las
   cierra): con una sesión abierta del par (fila de
   `tandem_sessions` con `ended_at` nulo) y una fila `video_calls` `active` insertadas directamente
   con `db(...)`, `await calls.endBetween(A, B, "reported")` deja la fila `ended` con `end_reason =
   'reported'` y A y B reciben `call:ended`; sin fila abierta no lanza. Limpieza de arranque (**es el último caso
   de `server/test/video-calls.test.js`**, porque cierra todas las llamadas abiertas): inserta por SQL una fila `pending` y una
   `active`, crea un motor nuevo con `createCallEngine({ io, getOpenSession: () => null })`, `await
   engine.ready` → ambas quedan `ended` con `end_reason = 'session_ended'` y `ended_at` no nulo.
Ninguna interferencia entre archivos es posible: `vitest.config.js` fija `fileParallelism: false`,
   `resetUserData()` vacía `users` con `truncate ... cascade` (arrastra `tandem_sessions` y
   `video_calls`) y en `npm run ci` Playwright corre recién después de que terminó `vitest run`.
   Además: la migración `002` se aplicó (existe `video_calls`) y un `insert` en `reports` con
   `reason = 'recorded_without_consent'` no falla.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** `npm run db:migrate` corre después de la migración 001 **THE SYSTEM SHALL** crear la tabla `video_calls` y aceptar `recorded_without_consent` como motivo en `reports`, sin modificar `db/migrations/001_schema.js`.
2. **WHEN** un participante de una sesión abierta emite `call:propose` **THE SYSTEM SHALL** insertar una fila `pending` en `video_calls` y emitir `call:proposed` sólo al otro participante.
3. **WHEN** alguien que no es participante de esa sesión emite cualquier evento `call:*` **THE SYSTEM SHALL** responder el ack con `"NOT_PARTICIPANT"` y no reenviar nada, y **WHEN** ya hay una llamada pendiente o activa en la sesión o la última propuesta fue hace menos de 10 segundos **THE SYSTEM SHALL** responder `"CALL_BUSY"` o `"CALL_RATE_LIMITED"` respectivamente.
4. **WHEN** nadie responde durante `VIDEO_INVITE_TTL_SEC` **THE SYSTEM SHALL** marcar la fila `expired` y emitir `call:expired` a ambos, y **WHEN** el invitado rechaza o quien propuso cancela **THE SYSTEM SHALL** marcarla `rejected` o `cancelled`.
5. **WHEN** el invitado acepta **THE SYSTEM SHALL** poner la fila `active` con `started_at` y emitir `call:accepted` a ambos, y **WHEN** la llamada está activa **THE SYSTEM SHALL** reenviar el `call:ready` del invitado sólo a quien propuso y `call:offer`, `call:answer` y `call:ice` sólo al otro participante, y **WHEN** alguien cuelga o la sesión termina **THE SYSTEM SHALL** marcar la fila `ended` con `end_reason` `hangup` o `session_ended` y emitir `call:ended` a ambos.
6. **WHEN** `endBetween(A, B, "reported")` corre sobre una fila `video_calls` abierta insertada por SQL en una sesión abierta del par **THE SYSTEM SHALL** marcarla `ended` con `end_reason = 'reported'` y emitir `call:ended`, y **WHEN** se crea el motor de llamadas **THE SYSTEM SHALL** cerrar las filas `pending` y `active` con `end_reason = 'session_ended'`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                  # expect: exit 0
npm run db:migrate                            # expect: exit 0 (aplica 002 sobre la base de desarrollo)
npm run db:test:prepare                       # expect: exit 0
npm test -- server/test/video-calls.test.js   # expect: exit 0, 0 failed
npm test                                      # expect: exit 0, 0 failed (incluye el chequeo de demoras literales de session-engine.test.js)
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 34: video-calls-server (E4-T12)"   # lo ejecuta el equipo, no el agente
git tag step-34-video-calls-server   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-34-video-calls-server   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 35 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-34-video-calls-server
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T13` — Servidores ICE: TURN de Cloudflare o STUN

**Depends on:** `E4-T12` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existe el endpoint que entrega servidores ICE a los participantes de una sesión activa: credenciales TURN de Cloudflare cuando están configuradas, STUN público si no, sin exponer el token. Ningún test llama a Cloudflare: el `fetch` se inyecta (`createApp({ fetchImpl })`). El token vive sólo en el servidor y no aparece ni en respuestas ni en logs.

**Files**
- `server/calls/ice.js`
- `server/calls/routes.js`
- `server/app.js`
- `server/test/ice-servers.test.js`

**Implementación**

Servidores ICE desde nuestro backend: TURN de Cloudflare cuando hay credenciales, STUN público si
no. El token de Cloudflare nunca llega al navegador ni a los logs.

1. **`server/calls/ice.js`** — `export function createIceProvider({ fetchImpl = (...args) =>
   globalThis.fetch(...args), keyId = videoConfig.turnKeyId, apiToken = videoConfig.turnApiToken,
   now = () => Date.now() } = {})` → `{ getIceServers() }`:
   - sin `keyId` o sin `apiToken` → devuelve `videoConfig.stunOnly` sin llamar a `fetchImpl`;
   - con caché vigente (`now() < cachedAt + videoConfig.iceCacheMs`) → devuelve lo cacheado;
   - si no: `fetchImpl("https://rtc.live.cloudflare.com/v1/turn/keys/" + keyId +
     "/credentials/generate-ice-servers", { method: "POST", headers: { Authorization: "Bearer " +
     apiToken, "Content-Type": "application/json" }, body: JSON.stringify({ ttl:
     videoConfig.turnCredentialTtlSec }) })` (`fetch` global de Node, sin dependencias nuevas). Respuesta
     2xx (Cloudflare documenta 201) con `iceServers` array → la cachea y la devuelve tal cual. Respuesta
     no 2xx, JSON sin `iceServers` o excepción de red → `console.warn` con el estado HTTP (nunca el
     token ni los headers) y devuelve `videoConfig.stunOnly`, sin cachear.
2. **`server/calls/routes.js`** — `createCallsRouter(deps)` con `requireOnboarded`:
   `GET /api/calls/ice-servers` → si el usuario no es participante de una `tandem_sessions` con
   `ended_at is null` → 403 `FORBIDDEN`; si no, `{ data: { iceServers } }` de un único
   `createIceProvider({ fetchImpl: deps.fetchImpl })` creado por router.
3. **`server/app.js`** — monta `createCallsRouter(deps)` en `/api` antes del 404.
4. **`server/test/ice-servers.test.js`**:
   - `createIceProvider({ fetchImpl: fake, keyId: "k1", apiToken: "t1" })` con `fake` que responde
     201 `{ iceServers: [{ urls: ["turn:turn.example:3478"], username: "u", credential: "c" }] }` →
     devuelve ese mismo array; `fake` recibió la URL con `k1`, `method` `POST`, `Authorization`
     `Bearer t1`, `Content-Type: application/json` y el body `{"ttl":86400}`; una segunda llamada no
     vuelve a llamar a `fake` (caché);
   - `fake` que responde 500 → STUN-only `[{ urls: "stun:stun.cloudflare.com:3478" }]`, y
     `console.warn` (espiado con `vi.spyOn`) no contiene `t1`;
   - sin `keyId`/`apiToken` → STUN-only y `fake` sin llamar;
   - HTTP: usuario logueado sin sesión abierta → 403 `FORBIDDEN`; participante de una sesión abierta
     (fila insertada con `ended_at` null) con `createApp({ fetchImpl: fake })` y `.env` sin
     credenciales → 200 con el STUN-only; anónimo → 401.
   Ningún test llama a Cloudflare.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** hay credenciales de TURN y Cloudflare responde 201 con `iceServers` **THE SYSTEM SHALL** devolver esos `iceServers` tal cual, habiendo llamado `POST .../credentials/generate-ice-servers` con `Authorization: Bearer <token>` y body `{"ttl":86400}`, y SHALL reutilizarlos desde la caché en la llamada siguiente.
2. **WHEN** faltan las credenciales o Cloudflare responde con un estado que no es 2xx **THE SYSTEM SHALL** devolver sólo `[{ urls: "stun:stun.cloudflare.com:3478" }]` sin escribir el token en ningún log.
3. **WHEN** un usuario sin una sesión tándem abierta pide `GET /api/calls/ice-servers` **THE SYSTEM SHALL** responder 403 `"FORBIDDEN"`, y 401 si es anónimo.
4. **WHEN** un participante de una sesión abierta pide `GET /api/calls/ice-servers` **THE SYSTEM SHALL** responder 200 con `{ data: { iceServers } }`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                  # expect: exit 0
npm run db:test:prepare                       # expect: exit 0
npm test -- server/test/ice-servers.test.js   # expect: exit 0, 0 failed
npm test                                      # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 35: ice-servers-api (E4-T13)"   # lo ejecuta el equipo, no el agente
git tag step-35-ice-servers-api   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-35-ice-servers-api   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 36 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-35-ice-servers-api
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T14` — Motor de llamada WebRTC y calidad adaptativa

**Depends on:** `E4-T13`, `E4-T5` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen el motor de videollamada del cliente con `RTCPeerConnection` nativo y la calidad adaptativa de tres niveles (1080p / 720p / 480p) decidida por una función pura probada en Node. Sin librerías de WebRTC (`simple-peer` está abandonada): API nativa del navegador. Los criterios assertan la decisión de tier y los parámetros de encoding, nunca la resolución recibida, que depende de la cámara y del control de congestión del navegador. El handshake es determinístico: tras `call:accepted` cada lado se prepara y el invitado emite `call:ready`; sólo entonces quien propuso ofrece. Los candidatos ICE que llegan antes de `setRemoteDescription` se encolan. El e2e del paso 37 es la compuerta del handshake real.

**Files**
- `client/src/call/quality.js`
- `client/src/call/useVideoCall.js`
- `client/test/quality.test.js`

**Implementación**

Motor de llamada en el cliente con `RTCPeerConnection` nativo (sin librerías) y calidad adaptativa
1080p / 720p / 480p decidida por una función pura probada en Node.

1. **`client/src/call/quality.js`** — **único** lugar con los números de calidad:

```js
export const TIERS = [
  { id: "1080p", label: "HD 1080p", scaleResolutionDownBy: 1, maxBitrate: 3_500_000 },
  { id: "720p", label: "HD 720p", scaleResolutionDownBy: 1.5, maxBitrate: 1_800_000 },
  { id: "480p", label: "SD 480p", scaleResolutionDownBy: 2.25, maxBitrate: 800_000 },
];

export const VIDEO_CONSTRAINTS = {
  video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
  audio: true,
};

export const STATS_INTERVAL_MS = 2000;
export const DOWNGRADE_SAMPLES = 2;
export const UPGRADE_SAMPLES = 5;
export const DOWNGRADE_LOSS = 0.05;
export const UPGRADE_LOSS = 0.02;
export const DOWNGRADE_BITRATE_FACTOR = 0.8;
export const UPGRADE_BITRATE_FACTOR = 1.2;
```

   - `export function encodingFor(tierId)` → `{ scaleResolutionDownBy, maxBitrate }` del tier.
   - `export function nextTier(currentTierId, samples)` (función pura; `samples` = array de `{
     lossRatio, availableBitrate }`, el más nuevo al final; índice 0 = mejor calidad):
     - **bajar un tier** si los últimos `DOWNGRADE_SAMPLES` muestras tienen cada una `lossRatio >
       DOWNGRADE_LOSS` o `availableBitrate < maxBitrate del tier actual × DOWNGRADE_BITRATE_FACTOR`
       (y existe un tier más bajo);
     - si no, **subir un tier** si hay al menos `UPGRADE_SAMPLES` muestras y las últimas
       `UPGRADE_SAMPLES` tienen todas `lossRatio < UPGRADE_LOSS` y `availableBitrate ≥ maxBitrate del
       tier inmediatamente mejor × UPGRADE_BITRATE_FACTOR`;
     - si no, queda igual. Nunca salta dos tiers.
   - `export function statsToSample(stats)` (pura; `stats` = array de objetos de
     `RTCStatsReport`): `lossRatio` = `fractionLost` del `remote-inbound-rtp` de `kind: "video"` (0 si
     no hay); `availableBitrate` = `availableOutgoingBitrate` del `candidate-pair` con `nominated`
     (o `selected`) `true` (`Number.POSITIVE_INFINITY` si no hay dato, para no bajar sin evidencia).
2. **`client/src/call/useVideoCall.js`** — hook de una sesión: `useVideoCall({ sessionId, socket })`
   → `{ status, incoming, localStream, remoteStream, tierId, cameraOn, micOn, error, propose,
   respond, cancel, hangup, toggleCamera, toggleMic }`.
   - **Handshake determinístico (preparación explícita).** Al recibir `call:accepted`, quien propuso
     registra **primero** el handler de `call:ready` (antes de la preparación, para no perderlo si el
     invitado es más rápido); después **cada** lado hace, en este orden: `getUserMedia` (abajo) → `GET /api/calls/ice-servers` con `api.get` →
     `new RTCPeerConnection({ iceServers })` + `addTrack` de las pistas locales → registra sus
     handlers `call:offer`, `call:answer` y `call:ice` para ese `callId`. Recién entonces el
     **invitado** emite `call:ready { callId }`. Quien propuso crea la oferta **sólo** al recibir
     `call:ready` (y sólo si ya terminó su propia preparación; si `call:ready` llega antes, lo anota y
     ofrece al terminar). Nunca se ofrece al recibir `call:accepted`.
   - Medios: `navigator.mediaDevices.getUserMedia(VIDEO_CONSTRAINTS)`; si falla por la cámara
     (`NotFoundError`/`NotAllowedError`/`OverconstrainedError`), reintenta con `{ audio: true }` y
     sigue sólo con audio (`cameraOn: false`, `error: "camera_unavailable"`); si también falla el
     micrófono → emite `call:hangup { callId, reason: "failed" }` y `error: "mic_unavailable"`.
   - Señalización: `call:ready` (en quien propuso) → `createOffer` → `setLocalDescription` →
     `call:offer`; `call:offer` → `setRemoteDescription` → `createAnswer` → `setLocalDescription` →
     `call:answer`; `call:answer` → `setRemoteDescription`; `onicecandidate` → `call:ice`.
   - **Cola de candidatos:** en los dos lados, un `call:ice` que llega antes de que
     `setRemoteDescription` haya **resuelto** se guarda en un array `pendingCandidates`; cuando
     `setRemoteDescription` resuelve se vacía en orden con `addIceCandidate` y, desde ahí, cada
     `call:ice` va directo a `addIceCandidate`;
     `call:ended`/`call:rejected`/`call:expired`/`call:cancelled` → cierra el `RTCPeerConnection` y
     detiene las pistas locales.
   - Calidad: tier inicial `"1080p"`. `setParameters` se aplica **sólo después de que
     `setLocalDescription` resolvió en ese lado** (antes, `sender.getParameters().encodings` puede
     venir vacío y no hay nada que configurar): `const params = sender.getParameters();` y
     `sender.setParameters({ ...params, encodings: [{ ...(params.encodings[0] ?? {}), ...encodingFor(tier) }] })`.
     Cada `STATS_INTERVAL_MS` lee `pc.getStats()`, agrega `statsToSample` a las muestras (guarda las
     últimas `UPGRADE_SAMPLES`) y calcula `nextTier`; **en cada cambio de tier vacía el array de
     muestras** (las viejas describen otro tier) y vuelve a aplicar `setParameters` con el tier nuevo.
   - `toggleCamera`/`toggleMic` cambian `track.enabled` y el estado; `hangup` emite `call:hangup`.
   - Ningún número de calidad o intervalo fuera de `quality.js`.
3. **`client/test/quality.test.js`** (Vitest en Node) con tablas literales:

| Tier actual | Muestras (más nueva al final) `{ lossRatio, availableBitrate }` | Resultado |
|---|---|---|
| `1080p` | `{0.06, 5000000}`, `{0.07, 5000000}` | `720p` |
| `1080p` | `{0.07, 5000000}`, `{0.01, 5000000}` | `1080p` (sólo una mala de las últimas 2) |
| `720p` | `{0.01, 1200000}`, `{0.01, 1200000}` | `480p` (1 200 000 < 1 440 000) |
| `480p` | `{0.2, 100000}`, `{0.2, 100000}` | `480p` (no hay tier más bajo) |
| `480p` | 5 × `{0.01, 2200000}` | `720p` (2 200 000 ≥ 2 160 000) |
| `480p` | 4 × `{0.01, 2200000}` | `480p` (faltan muestras) |
| `480p` | 5 × `{0.01, 2000000}` | `480p` (2 000 000 < 2 160 000) |
| `720p` | 5 × `{0.01, 4200000}` | `1080p` (4 200 000 ≥ 4 200 000) |
| `480p` | 5 × `{0.0, 10000000}` | `720p` (nunca salta a `1080p`) |
| `1080p` | 5 × `{0.0, 10000000}` | `1080p` (ya es el mejor) |

   Además: `encodingFor("720p")` es `{ scaleResolutionDownBy: 1.5, maxBitrate: 1800000 }`;
   `statsToSample` con `[{ type: "remote-inbound-rtp", kind: "video", fractionLost: 0.03 }, { type:
   "candidate-pair", nominated: true, availableOutgoingBitrate: 2500000 }]` →
   `{ lossRatio: 0.03, availableBitrate: 2500000 }`; y un recorrido de los `.js`/`.jsx` de
   `client/src/` (salvo `quality.js`) no encuentra `scaleResolutionDownBy:` con un número ni los
   literales `3_500_000`, `1_800_000`, `800_000`, `3500000`, `1800000` u `800000`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** `nextTier` recibe dos últimas muestras con pérdida mayor al 5 % o bitrate disponible menor al 80 % del `maxBitrate` del tier actual **THE SYSTEM SHALL** bajar exactamente un tier, sin bajar de `480p`.
2. **WHEN** `nextTier` recibe 5 muestras seguidas con pérdida menor al 2 % y bitrate disponible de al menos el 120 % del `maxBitrate` del tier inmediatamente mejor **THE SYSTEM SHALL** subir exactamente un tier, nunca dos, y con menos muestras SHALL quedarse igual.
3. **WHEN** se piden los parámetros de `1080p`, `720p` y `480p` **THE SYSTEM SHALL** devolver `scaleResolutionDownBy` 1, 1.5 y 2.25 y `maxBitrate` 3500000, 1800000 y 800000 respectivamente.
4. **WHEN** `statsToSample` recibe un `remote-inbound-rtp` de video y un `candidate-pair` nominado **THE SYSTEM SHALL** devolver su `fractionLost` como `lossRatio` y su `availableOutgoingBitrate` como `availableBitrate`.
5. **WHEN** se recorre `client/src/` **THE SYSTEM SHALL** no encontrar escalas ni bitrates de los tiers fuera de `client/src/call/quality.js`, y `npm run build` SHALL salir con 0.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                              # expect: exit 0
npm test -- client/test/quality.test.js   # expect: exit 0, 0 failed
npm run build                             # expect: exit 0
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 36: call-engine-client (E4-T14)"   # lo ejecuta el equipo, no el agente
git tag step-36-call-engine-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-36-call-engine-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 37 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-36-call-engine-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E4-T15` — Videollamada en la pantalla de sesión

**Depends on:** `E4-T14`, `E4-T11` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existe la videollamada dentro de la sesión: botón, aviso obligatorio contra grabaciones, panel de video con controles e insignia de calidad; cierra la épica con toda la suite E2E en verde. `getUserMedia` exige contexto seguro: `localhost` sirve para los E2E; con dos celulares hace falta el HTTPS de Railway (checklist de §20.1). El aviso es obligatorio para ambos antes de unirse.

**Files**
- `client/src/pages/session/CallNoticeDialog.jsx`
- `client/src/pages/session/CallPanel.jsx`
- `client/src/pages/session/SessionPage.jsx`
- `e2e/video-call.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Videollamada en la pantalla de sesión: botón, aviso obligatorio, panel de video con controles e
insignia de calidad. Último paso de la épica 04: su Verify corre toda la suite E2E.
`playwright.config.js` ya trae `--use-fake-ui-for-media-stream` y `--use-fake-device-for-media-stream`.

1. **`client/src/pages/session/CallNoticeDialog.jsx`** — subcomponente (sin `route`),
   `role="dialog"` con el aviso literal `call.notice` y dos variantes:
   - **quien llama**: título "Iniciar videollamada", texto del aviso, botones "Acepto y llamar" y
     "Cancelar";
   - **quien recibe** (ante `call:proposed`): título "<nombre> quiere hacer una videollamada", texto
     del aviso, cuenta regresiva hasta `expiresAt` (con `serverOffsetMs`), botones "Acepto y me uno" y
     "Rechazar".
   Nadie se une sin pulsar el botón que acepta el aviso. Foco atrapado y Escape = Cancelar/Rechazar.
2. **`client/src/pages/session/CallPanel.jsx`** — subcomponente: sobre el área del chat (el banner de
   idioma, la cuenta regresiva y la tarjeta de sugerencias siguen visibles), `<video
   data-testid="remote-video" autoplay playsinline>` con el stream remoto y `<video
   data-testid="local-video" autoplay playsinline muted>` como vista previa; insignia
   `data-testid="call-quality"` con la etiqueta del tier ("HD 1080p" / "HD 720p" / "SD 480p");
   botones "Cámara" y "Micrófono" con `aria-pressed` igual al estado encendido, y "Colgar". Si
   `remoteVideo.play()` rechaza, muestra el botón "Tocá para activar el audio" que vuelve a llamar
   `play()`. Mensajes: `camera_unavailable` → "No pudimos usar tu cámara: seguís sólo con audio";
   `mic_unavailable` → "Sin micrófono no se puede unir a la videollamada".
3. **`client/src/pages/session/SessionPage.jsx`** — usa `useVideoCall({ sessionId, socket })`; botón
   "Videollamada" visible sólo con la sesión abierta y sin llamada en curso; mientras la propuesta
   está pendiente muestra "Llamando…" con "Cancelar"; ante `call:rejected` → "Rechazó la
   videollamada", `call:expired` → "Nadie respondió", `call:ended` → "La videollamada terminó" (con
   `reason = "failed"` → "Tu compañero no pudo unirse"); rate limit → "Esperá unos segundos para
   volver a llamar". Monta `CallNoticeDialog` y `CallPanel`.
4. **`e2e/video-call.spec.js`** (dispositivos falsos de Chromium; `test.afterAll(closeDb)`). Para
   evitar el fin programado de la sesión E2E (20 s), cada test arranca la sesión, espera "¿Extender
   la sesión?" y ambos pulsan "Extender" (sin timer de fin) antes de llamar:
   - A pulsa "Videollamada" → ve el aviso → "Acepto y llamar"; B ve el diálogo con el texto
     literal "Grabar o capturar sin consentimiento está prohibido y es motivo de suspensión." →
     "Acepto y me uno"; en ambos, `remote-video` tiene `videoWidth > 0` antes de 15 s
     (`expect.poll` sobre `el.videoWidth`) y `call-quality` muestra una de las tres etiquetas;
   - A pulsa "Micrófono" → `aria-pressed="false"`; "Cámara" → `aria-pressed="false"`;
   - A pulsa "Colgar" → en ambos desaparece `remote-video` y se ve "La videollamada terminó";
   - rechazo (sesión propia): A propone, B "Rechazar" → A ve "Rechazó la videollamada" y el botón
     "Videollamada" vuelve a estar disponible;
   - fin de sesión (sesión propia): llamada activa y A pulsa "Salir" → ambos ven `session-ended` y ya no hay
     `remote-video`.
5. **`client/src/i18n/es.json` / `en.json`** — claves `call.*`, con `call.notice` literal: es "Grabar o
   capturar sin consentimiento está prohibido y es motivo de suspensión."; en "Recording or capturing
   without consent is prohibited and is grounds for suspension.".

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un participante pulsa "Videollamada" o recibe una propuesta **THE SYSTEM SHALL** mostrar el aviso "Grabar o capturar sin consentimiento está prohibido y es motivo de suspensión." y unirlo sólo después de pulsar "Acepto y llamar" o "Acepto y me uno".
2. **WHEN** ambos aceptan con los dispositivos falsos de Chromium **THE SYSTEM SHALL** mostrar en los dos un `remote-video` con `videoWidth` mayor que 0 antes de 15 s y la insignia `call-quality` con "HD 1080p", "HD 720p" o "SD 480p".
3. **WHEN** un participante pulsa "Micrófono" o "Cámara" **THE SYSTEM SHALL** poner su `aria-pressed` en `false`, y **WHEN** pulsa "Colgar" **THE SYSTEM SHALL** quitar `remote-video` en ambos y mostrar "La videollamada terminó".
4. **WHEN** el invitado pulsa "Rechazar" **THE SYSTEM SHALL** mostrar a quien llamó "Rechazó la videollamada".
5. **WHEN** la sesión termina con una llamada activa **THE SYSTEM SHALL** terminar la llamada en ambos y mostrar `session-ended`.
6. **WHEN** corre `npm run test:e2e` completo al cerrar la épica **THE SYSTEM SHALL** salir con 0 (regresión de todos los specs anteriores).

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                 # expect: exit 0
npm run db:test:prepare                      # expect: exit 0
npm run test:e2e -- e2e/video-call.spec.js   # expect: exit 0, 0 failed
npm run db:test:prepare                      # expect: exit 0 (base limpia antes de la suite completa)
npm run test:e2e                             # expect: exit 0, 0 failed (toda la suite: regresión de la épica)
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 37: call-panel-client (E4-T15)"   # lo ejecuta el equipo, no el agente
git tag step-37-call-panel-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-37-call-panel-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 38 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-37-call-panel-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

---

## Epic acceptance

La épica está hecha cuando todas sus tareas están `done` **y**:

1. **WHEN** corren `e2e/session.spec.js`, `e2e/extension.spec.js` y `e2e/video-call.spec.js` **THE SYSTEM SHALL** completar entre dos contextos la invitación, la sesión con cambio de fase, la extensión, una nota de voz y una videollamada.
2. **WHEN** un participante pierde la conexión más allá de la gracia **THE SYSTEM SHALL** cerrar la sesión con `partner_disconnected` y liberar a ambos en la presencia.

```bash
npm run lint && npm run db:test:prepare && npm test
npm run test:e2e
```

Desde la raíz del proyecto. Ambos criterios se deciden con estos comandos.

## Pitfalls

- **Fin que corre dos veces** — leave, gracia y fin programado pueden coincidir; `endSession` sin `where ended_at is null` emite dos `session.ended` y duplica rachas.
- **Timers huérfanos en tests** — cancelá todos los timers en `endSession` y en `io.close`, o Vitest queda esperando.
- **Safari y audio** — MediaRecorder graba `audio/mp4`; compará el tipo sin `;codecs=`.
- **`getUserMedia` fuera de contexto seguro** — sólo funciona en HTTPS o `localhost`: para dos celulares hace falta el deploy HTTPS de Railway.
- **Probar la resolución recibida** — depende de la cámara y del control de congestión del navegador; los tests assertan la decisión de tier y los parámetros de encoding, nunca los píxeles.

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
