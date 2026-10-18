# Epic 02: Perfil

> Existe el recorrido completo de una persona nueva: onboarding, perfil con preferencias, test de nivel y todo el contenido sembrado.

| | |
|---|---|
| **Epic id** | `02-perfil` |
| **Tasks** | `E2-T1` … `E2-T2` … `E2-T3` … `E2-T4` … `E2-T5` … `E2-T6` … `E2-T7` (pasos 10, 11, 12, 13, 14, 15, 16 del blueprint) |
| **Depends on** | `01-base` |
| **Unlocks** | `03-social`, `06-practica-gamificacion` |
| **Parallel with** | ninguna |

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
| `users` | native_language, learning_language, level, bio, avatar_preset, avatar_path, timezone, theme, ui_language, onboarding_completed_at, placement_completed_at | idiomas distintos (`users_languages_differ`) |
| `user_interests` | 3–8 por usuario | validado en la API |
| `placement_questions`, `placement_attempts` | 10 por idioma, dificultad 1..10; intentos con score y nivel | pasos 13–15 |
| `topic_questions`, `flashcards`, `achievements` | contenido sembrado | upsert por `key` |

## Contracts

**Consumed** — ya existe, no lo reconstruyas:

| From | Interface | Guarantee |
|---|---|---|
| `01-base` | `createApp`, `db`, `AppError`, `validate`, guardas, `events`, `api.js`, `useI18n` | ver contratos producidos de 01-base |
| Bootstrap | `server/test/helpers.js` (`createUser`, `loginAgent`, `resetUserData`, `CLIENT_HEADER`) | estables |
| Bootstrap | `e2e/helpers.js` (`createReadyUser`, `createMatch`, `loginContext`, `latestMailToken`, `closeDb`) | estables |

**Produced** — las épicas siguientes dependen de estas firmas exactas. Cambiar una las rompe:

| Export | Signature | Used by |
|---|---|---|
| `server/lib/uploads.js` | `avatarUpload`, `sniffImage(buffer)`, `saveUpload(subdir, buffer, ext)`, `absoluteUploadPath`, `deleteUpload` | 04 (voz) |
| `server/placement/scoring.js` | `levelForScore(score) → "beginner"|"intermediate"|"advanced"` | — |
| evento `placement.completed` | `{ userId, level }` | 06 |
| `server/lib/events.js` → `events`, `EVENTS` | EventEmitter + nombres de todos los eventos de dominio (§5) | 03–06 |

## Conventions that bite in this area

- El tipo de imagen se decide por los bytes (`sniffImage`), nunca por la extensión.
- Cambiar los idiomas después del test vuelve a pedir el test (`placement_completed_at = null`).
- El contenido lleva `key` estables: cambiar una key duplica la fila.

Reglas completas del proyecto: `CLAUDE.md`. Reglas por área: `.claude/rules/*.md`. Ambas están en la raíz del proyecto: el Bootstrap las copió desde el `workspace/` del bundle antes de la primera tarea.

---

## Tasks

En el mismo orden que `tasks.json`. Ese orden es el orden de construcción: trabajá de arriba hacia abajo y no reordenes por prioridad.

### `E2-T1` — API de perfil, onboarding y avatar

**Depends on:** `E1-T5` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen el catálogo público, la edición de perfil que completa el onboarding y la subida segura de avatar. Verificá el tipo de imagen por los primeros bytes, no por la extensión ni por el mimetype que manda el navegador. Mapeá los errores de multer a 413/422: sin eso un archivo grande termina en 500.

**Files**
- `server/lib/uploads.js`
- `server/profile/routes.js`
- `server/app.js`
- `server/test/profile.test.js`

**Implementación**

API de perfil, onboarding y avatar.

1. **`server/lib/uploads.js`**
   - `avatarUpload`: `multer({ storage: multer.memoryStorage(), limits: { fileSize:
     config.uploads.maxBytes, files: 1 } }).single("avatar")` envuelto en un middleware que convierte
     `MulterError` `LIMIT_FILE_SIZE` en `AppError(413, "PAYLOAD_TOO_LARGE", …)` y cualquier otro
     `MulterError` en `AppError(422, "VALIDATION_ERROR", …)` (sin ese mapeo multer termina en 500).
   - `sniffImage(buffer)` → `"image/jpeg"` (bytes `FF D8 FF`), `"image/png"` (`89 50 4E 47 0D 0A 1A
     0A`), `"image/webp"` (`RIFF` en 0–3 y `WEBP` en 8–11) o `null`.
   - `saveUpload(subdir, buffer, ext)` → crea `path.join(config.uploadDir, subdir)` y escribe
     `<randomUUID()>.<ext>`; devuelve la ruta relativa `subdir/<archivo>`.
     `absoluteUploadPath(relative)` y `deleteUpload(relative)` (ignora si no existe).
2. **`server/profile/routes.js`** — `createProfileRouter()`:
   - `GET /api/catalog` (público): `{ languages, interests, avatars }` ordenados.
   - `PATCH /api/me/profile` (`requireVerified`): esquema zod con campos opcionales `displayName`
     (1–40), `nativeLanguage`/`learningLanguage` (código existente en `languages`), `interestIds`
     (enteros únicos existentes, entre 3 y 8), `bio` (≤ 160 o `null`), `avatarPreset` (clave
     existente), `timezone` (`Intl.supportedValuesOf("timeZone")` lo incluye o es `"UTC"`), `theme`
     (`system|light|dark`), `uiLanguage` (`es|en`). Tras combinar con lo guardado, nativo y
     aprendizaje deben diferir (422). Todo en una transacción: `update users` y, si vino
     `interestIds`, reemplaza `user_interests`. Si cambian los idiomas después del test, pone `level`
     y `placement_completed_at` en `null`. Si quedan idiomas, ≥ 3 intereses, avatar (preset o foto) y
     zona horaria, y `onboarding_completed_at` era `null`, lo fija en `now()`. Responde
     `{ data: { user } }` con `serializeUser`.
   - `POST /api/me/avatar` (`requireVerified`): `avatarUpload` → `sniffImage` (null → 415
     `UNSUPPORTED_MEDIA`) → `saveUpload("avatars", …)` → guarda `avatar_path`, borra la foto anterior.
   - `GET /api/users/:id/avatar` (`requireAuth`): usuario existente, no `deleted`, con `avatar_path`
     → `res.type(<mime por extensión>).sendFile(absoluto)`; si no, 404.
3. **`server/app.js`** — monta `createProfileRouter()` en `/api` antes del 404.
4. **`server/test/profile.test.js`**: onboarding completo (200, `onboardingCompleted: true`); cada
   rechazo 422 (idiomas iguales, 2 y 9 intereses, bio de 161, zona `Mars/Base`) sin cambios en la
   fila; PNG chico (`Buffer` con la firma PNG + bytes) → 200 y `GET` avatar 200 `image/png` logueado
   / 401 anónimo; 2 MB + 1 byte → 413; bytes de texto con nombre `.png` → 415; ningún archivo nuevo
   en `UPLOAD_DIR/avatars` tras los rechazos.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** `PATCH /api/me/profile` fija nativo `es`, aprendizaje `en`, entre 3 y 8 intereses, un avatar predefinido y una zona IANA válida **THE SYSTEM SHALL** responder 200 con `onboardingCompleted: true` y fijar `users.onboarding_completed_at`.
2. **WHEN** `PATCH /api/me/profile` envía idiomas iguales, menos de 3 o más de 8 intereses, una bio de más de 160 caracteres o una zona horaria desconocida **THE SYSTEM SHALL** responder 422 `"VALIDATION_ERROR"` sin cambiar la fila.
3. **WHEN** `POST /api/me/avatar` sube un PNG de 2 MB o menos **THE SYSTEM SHALL** guardarlo bajo `UPLOAD_DIR/avatars/`, y `GET /api/users/:id/avatar` SHALL responder 200 `image/png` a un usuario logueado y 401 a uno anónimo.
4. **WHEN** la subida supera 2 MB o sus bytes no son jpeg/png/webp **THE SYSTEM SHALL** responder 413 `"PAYLOAD_TOO_LARGE"` o 415 `"UNSUPPORTED_MEDIA"` sin guardar ningún archivo.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                              # expect: exit 0
npm run db:test:prepare                   # expect: exit 0
npm test -- server/test/profile.test.js   # expect: exit 0, 0 failed
npm test                                  # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 10: profile-api (E2-T1)"   # lo ejecuta el equipo, no el agente
git tag step-10-profile-api   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-10-profile-api   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 11 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-10-profile-api
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E2-T2` — Asistente de onboarding y avatares

**Depends on:** `E2-T1`, `E1-T7` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen el asistente de onboarding de 4 pasos y los 12 avatares predefinidos en SVG. La zona horaria se toma del navegador (`Intl.DateTimeFormat().resolvedOptions().timeZone`), nunca se le pregunta a la persona. Volver un paso conserva lo elegido.

**Files**
- `client/src/components/Avatar.jsx`
- `client/src/pages/onboarding/OnboardingPage.jsx`
- `e2e/onboarding.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Asistente de onboarding.

1. **`client/src/components/Avatar.jsx`** — 12 avatares SVG inline (formas simples: cara circular de
   color + orejas/ojos según el animal), uno por clave del catálogo (`fox`, `owl`, `cat`, `dog`,
   `panda`, `koala`, `penguin`, `rabbit`, `bear`, `tiger`, `frog`, `whale`), con `role="img"` y
   `aria-label` del catálogo; si `hasPhoto`, `<img src="/api/users/<id>/avatar" alt="…">`. Sin
   descargas externas.
2. **`client/src/pages/onboarding/OnboardingPage.jsx`** — `route = { path: "/bienvenida", layout:
   "bare", guard: "verified" }`. Asistente de 4 pasos con un `h1` por paso: idiomas (dos `select`
   con label "Mi idioma nativo" y "Quiero aprender"), intereses (chips `button` con `aria-pressed`,
   contador; con menos de 3 o más de 8 el botón "Siguiente" queda deshabilitado y se lee "Elegí
   entre 3 y 8 intereses"), avatar (grilla de 12 presets como `radiogroup` "Avatar" + "Subir foto"
   con `input type="file" accept="image/jpeg,image/png,image/webp"`), bio opcional (contador 160).
   La zona horaria se manda sola con `Intl.DateTimeFormat().resolvedOptions().timeZone`. Volver un
   paso conserva lo elegido. "Terminar" hace `PATCH /api/me/profile`, invalida `["me"]` y navega a
   `/nivel`.
3. **`e2e/onboarding.spec.js`** (`test.afterAll(closeDb)`): `createReadyUser({ onboarded: false,
   placed: false })` + `loginContext` → `goto("/descubrir")` → URL `/bienvenida`; con 2 intereses
   "Siguiente" está deshabilitado y se ve "Elegí entre 3 y 8 intereses"; completa es → en, 3
   intereses, avatar "Zorro" → URL `/nivel` y `users.onboarding_completed_at` no nulo (con `db`); a
   375px cada paso tiene un solo `h1` y 0 px de scroll horizontal.
4. **`client/src/i18n/es.json` / `en.json`** — claves `onboarding.*` con esos textos.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un usuario verificado sin onboarding completa los 4 pasos del asistente (idiomas es → en, 3 intereses, avatar Zorro) **THE SYSTEM SHALL** guardar el perfil con `onboarding_completed_at` y llevarlo a `/nivel`.
2. **WHEN** en el paso de intereses hay menos de 3 elegidos **THE SYSTEM SHALL** mantener deshabilitado "Siguiente" y mostrar "Elegí entre 3 y 8 intereses".
3. **WHEN** el asistente se muestra a 375px de ancho **THE SYSTEM SHALL** tener exactamente un `h1` por paso y 0 px de scroll horizontal.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                 # expect: exit 0
npm run db:test:prepare                      # expect: exit 0
npm run test:e2e -- e2e/onboarding.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 11: onboarding-client (E2-T2)"   # lo ejecuta el equipo, no el agente
git tag step-11-onboarding-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-11-onboarding-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 12 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-11-onboarding-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E2-T3` — Página de perfil con tema e idioma persistidos

**Depends on:** `E2-T2` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existe la página de perfil con edición, tema (sistema/claro/oscuro) e idioma de UI persistidos por usuario, y cierre de sesión. El tema vive en `localStorage["tandem.theme"]` y en el perfil; el script de `client/index.html` lo aplica antes del primer pintado, así que al cargar `me` sólo hay que sincronizar los dos.

**Files**
- `client/src/lib/theme.js`
- `client/src/pages/profile/ProfilePage.jsx`
- `e2e/profile.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Página de perfil con tema e idioma de UI persistidos.

1. **`client/src/lib/theme.js`** — `applyTheme(pref)`: guarda `localStorage["tandem.theme"]`, calcula
   `dark` (con `matchMedia("(prefers-color-scheme: dark)")` si es `system`) y pone `data-theme` en
   `<html>`; escucha cambios del sistema mientras la preferencia sea `system`. `useSyncPreferences()`:
   cuando `useMe()` trae usuario, aplica `user.theme` y llama `setLang(user.uiLanguage)`.
2. **`client/src/pages/profile/ProfilePage.jsx`** — `route = { path: "/perfil", layout: "app",
   guard: "onboarded" }` (reemplaza el placeholder de la tab). `h1` "Perfil"; avatar, nombre e
   intereses; edición de nombre, bio, intereses y avatar; `radiogroup` "Tema" con "Sistema", "Claro",
   "Oscuro" (llama `applyTheme` y `PATCH`); `select` "Idioma de la interfaz" (Español / English) que
   hace `PATCH` y `setLang`; botón "Cerrar sesión" (`POST /api/auth/logout`, `queryClient.clear()`,
   navega a `/`). Llama `useSyncPreferences()`.
3. **`e2e/profile.spec.js`** (`test.afterAll(closeDb)`): usuario listo + `loginContext` →
   `/perfil`: la navegación "Navegación principal" tiene 4 links (Descubrir, Amigos, Practicar,
   Perfil) con `boundingBox().height >= 44`; elegir "Oscuro" → `reload()` → `html[data-theme="dark"]`
   y `users.theme = 'dark'` (con `db`); elegir English → los links dicen Discover, Friends, Practice,
   Profile y `html[lang="en"]`; "Log out" → URL `/` y `GET /api/auth/me` con `page.request` → 401.
4. **`client/src/i18n/es.json` / `en.json`** — claves `profile.*` con esos textos.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un usuario listo abre `/perfil` **THE SYSTEM SHALL** mostrar la navegación con 4 links (Descubrir, Amigos, Practicar, Perfil) de 44px de alto o más.
2. **WHEN** elige "Oscuro" y recarga **THE SYSTEM SHALL** mantener `data-theme="dark"` en `<html>` y guardar `users.theme = 'dark'`.
3. **WHEN** cambia "Idioma de la interfaz" a English **THE SYSTEM SHALL** mostrar los links "Discover", "Friends", "Practice" y "Profile" y poner `lang="en"` en `<html>`.
4. **WHEN** pulsa cerrar sesión **THE SYSTEM SHALL** llevarlo a `/` y `GET /api/auth/me` SHALL responder 401.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                              # expect: exit 0
npm run db:test:prepare                   # expect: exit 0
npm run test:e2e -- e2e/profile.spec.js   # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 12: profile-client (E2-T3)"   # lo ejecuta el equipo, no el agente
git tag step-12-profile-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-12-profile-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 13 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-12-profile-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E2-T4` — Seed de contenido: test de nivel y logros

**Depends on:** `E1-T3` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen el seed de contenido idempotente desde JSON y su primera parte: las 20 preguntas del test de nivel y los 8 logros. El seed lee sólo los archivos de contenido que existen, así el banco de preguntas y las tarjetas pueden llegar en el paso 14 sin tocar el seed. Las keys son estables: cambiar una duplica la fila.

**Files**
- `db/content/placement.json`
- `db/content/achievements.json`
- `db/seeds/02_content.js`
- `server/test/content.test.js`

**Implementación**

Seed de contenido y su primera parte: preguntas del test de nivel y logros. El contenido lo
escribe el builder con estas reglas; el equipo lo revisa después (no bloquea el paso).

1. **`db/content/placement.json`** — 20 filas con el formato de §4 "Seed data": 10 con
   `language: "en"` (para nativos de español) y 10 con `language: "es"` (para nativos de inglés).
   Dificultad 1..10 una vez cada una, de vocabulario básico (1–3) a gramática intermedia (4–7) y
   avanzada (8–10). `prompt` en el idioma de la fila, 4 `options`, `correctIndex` 0–3 variado. Keys
   `pl-en-01`…`pl-en-10`, `pl-es-01`…`pl-es-10`.
2. **`db/content/achievements.json`** — exactamente estas 8 filas:

| key | nameEs | nameEn | descriptionEs | descriptionEn | icon | sortOrder |
|---|---|---|---|---|---|---|
| `first_match` | Primer match | First match | Hiciste tu primer match. | You made your first match. | 🤝 | 1 |
| `first_session` | Primera sesión | First session | Completaste tu primera sesión tándem. | You completed your first tandem session. | 💬 | 2 |
| `first_extended_session` | Sesión extendida | Extended session | Extendiste una sesión con tu compañero. | You extended a session with your partner. | ⏱️ | 3 |
| `streak_3` | Racha de 3 días | 3-day streak | Practicaste 3 días seguidos. | You practiced 3 days in a row. | 🔥 | 4 |
| `streak_7` | Racha de 7 días | 7-day streak | Practicaste 7 días seguidos. | You practiced 7 days in a row. | 🏆 | 5 |
| `flashcards_50` | 50 tarjetas | 50 flashcards | Repasaste 50 tarjetas. | You reviewed 50 flashcards. | 🃏 | 6 |
| `first_ai_session` | Primera charla con IA | First AI chat | Practicaste con el tutor IA. | You practiced with the AI tutor. | 🤖 | 7 |
| `placement_done` | Nivel definido | Level set | Completaste el test de nivel. | You completed the placement test. | 🎯 | 8 |

3. **`db/seeds/02_content.js`** — `export async function seed(knex)`: para cada uno de
   `placement.json`, `topic-questions.json`, `flashcards.json` y `achievements.json`, si el archivo
   existe (`existsSync(new URL("../content/<archivo>", import.meta.url))`) lo lee con
   `JSON.parse(readFileSync(…, "utf8"))`; si no existe lo saltea (los dos restantes llegan en el
   paso 14). Pasa camelCase a snake_case, resuelve `interest` (key) a `interest_id` (interés
   inexistente → `Error` que nombra la `key` de la fila), guarda `options` como JSON y hace
   `insert(...).onConflict("key").merge()` en lotes de 100.
4. **`server/test/content.test.js`** (sobre `tandem_test`, sembrada por `db:test:prepare`): por
   idioma `es` y `en`, dificultades exactamente `[1..10]`, cada fila con 4 opciones y `correct_index`
   0–3; las 8 claves de logros con nombres en ambos idiomas; correr `seed(db)` de `02_content.js` dos
   veces no cambia los conteos de `placement_questions` ni de `achievements`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** `npm run db:seed` corre dos veces **THE SYSTEM SHALL** dejar los mismos conteos en `placement_questions` y `achievements` (upsert por `key`).
2. **WHEN** corre `server/test/content.test.js` **THE SYSTEM SHALL** encontrar exactamente una pregunta de nivel por dificultad 1..10 en cada idioma, cada una con 4 opciones y `correct_index` entre 0 y 3, y las 8 claves de logros con nombre en ambos idiomas.
3. **WHEN** falta alguno de los archivos de `db/content/` **THE SYSTEM SHALL** sembrar los demás sin error.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                              # expect: exit 0
npm run db:seed                           # expect: exit 0
npm run db:seed                           # expect: exit 0 (idempotente)
npm run db:test:prepare                   # expect: exit 0
npm test -- server/test/content.test.js   # expect: exit 0, 0 failed
npm test                                  # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 13: content-core (E2-T4)"   # lo ejecuta el equipo, no el agente
git tag step-13-content-core   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-13-content-core   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 14 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-13-content-core
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E2-T5` — Banco de 360 preguntas y tarjetas

**Depends on:** `E2-T4` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen el banco de 360 preguntas de conversación (5 por interés × idioma × nivel) y al menos 80 tarjetas por idioma, verificados por combinación. El grueso del paso es escribir contenido: hacelo por interés en tandas y corré el test seguido, que dice qué combinación falta. El test asserta mínimos por combinación, nunca un total global.

**Files**
- `db/content/topic-questions.json`
- `db/content/flashcards.json`
- `server/test/content.test.js`

**Implementación**

Banco de preguntas de conversación y tarjetas. `db/seeds/02_content.js` (paso 13) ya los carga
cuando existen; no hace falta editarlo.

1. **`db/content/topic-questions.json`** — 360 filas: para cada interés (`music`, `movies`,
   `travel`, `sports`, `food`, `books`, `technology`, `gaming`, `art`, `nature`, `science`,
   `fashion`) × idioma (`en`, `es`) × nivel, 5 preguntas abiertas escritas en el idioma de la fila.
   `beginner`: presente simple, vocabulario concreto ("What music do you listen to every day?");
   `intermediate`: experiencias y opiniones; `advanced`: hipótesis y debate. Keys
   `tq-<idioma>-<interés>-<nivel>-<01..05>`.
2. **`db/content/flashcards.json`** — al menos 80 por idioma (keys `fc-en-0001`…, `fc-es-0001`…), al
   menos 25 por nivel en cada idioma. Fila `en`: `word` y `example` en inglés, `translation` al
   español; fila `es`: al revés.
3. **`server/test/content.test.js`** — agrega: para cada combinación interés × idioma × nivel,
   `count >= 5` (un assert por combinación, nunca un total global); por idioma, ≥ 80 tarjetas y ≥ 25
   por nivel, todas con `word`, `translation` y `example` no vacíos; dos corridas de `seed(db)` no
   cambian los conteos de `topic_questions` ni de `flashcards`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** corre `server/test/content.test.js` **THE SYSTEM SHALL** encontrar 5 o más `topic_questions` en cada combinación interés × idioma × nivel, con un assert por combinación.
2. **WHEN** corre `server/test/content.test.js` **THE SYSTEM SHALL** encontrar 80 o más tarjetas por idioma, 25 o más por nivel en cada idioma, todas con `word`, `translation` y `example` no vacíos.
3. **WHEN** `npm run db:seed` corre dos veces **THE SYSTEM SHALL** dejar los mismos conteos en `topic_questions` y `flashcards`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                              # expect: exit 0
npm run db:seed                           # expect: exit 0
npm run db:seed                           # expect: exit 0 (idempotente)
npm run db:test:prepare                   # expect: exit 0
npm test -- server/test/content.test.js   # expect: exit 0, 0 failed
npm test                                  # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 14: content-topics-flashcards (E2-T5)"   # lo ejecuta el equipo, no el agente
git tag step-14-content-topics-flashcards   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-14-content-topics-flashcards   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 15 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-14-content-topics-flashcards
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E2-T6` — API del test de nivel y eventos de dominio

**Depends on:** `E2-T4`, `E1-T5` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existen el bus de eventos de dominio y la API del test de nivel de 10 preguntas con puntaje y nivel. `server/lib/events.js` define desde ya todas las constantes de eventos del proyecto (§5), aunque los demás emisores lleguen después. Las respuestas correctas nunca salen del servidor.

**Files**
- `server/lib/events.js`
- `server/placement/scoring.js`
- `server/placement/routes.js`
- `server/app.js`
- `server/test/placement.test.js`

**Implementación**

API del test de nivel y el bus de eventos de dominio.

1. **`server/lib/events.js`** — `export const events = new EventEmitter()` (`setMaxListeners(50)`) y
   `export const EVENTS = { PLACEMENT_COMPLETED: "placement.completed", MATCH_CREATED:
   "match.created", SESSION_ENDED: "session.ended", FLASHCARD_REVIEWED: "flashcard.reviewed",
   AI_SESSION_ENDED: "ai.session.ended", USER_STATUS_CHANGED: "user.status.changed",
   ACHIEVEMENT_UNLOCKED: "achievement.unlocked" }` (payloads en §5).
2. **`server/placement/scoring.js`** — `export const PLACEMENT_QUESTION_COUNT = 10;` y
   `export function levelForScore(score)`: 0–4 `beginner`, 5–7 `intermediate`, 8–10 `advanced`.
3. **`server/placement/routes.js`** — `createPlacementRouter()` con `requireOnboarded`:
   - `GET /api/placement` → `{ language, questions: [{ id, difficulty, prompt, options }] }` del
     idioma que aprende el usuario, por dificultad ascendente, **sin** `correctIndex`.
   - `POST /api/placement` → body `{ answers: [{ questionId, choice }] }` con exactamente 10
     respuestas, `questionId` únicos y todos del idioma del usuario, `choice` 0–3 (si no, 422).
     Transacción: inserta `placement_attempts`, actualiza `users.level` y
     `placement_completed_at = now()`. Después emite `EVENTS.PLACEMENT_COMPLETED` `{ userId, level }`.
     Responde `{ data: { score, level, user } }`. Repetirlo está permitido.
4. **`server/app.js`** monta el router.
5. **`server/test/placement.test.js`**: GET (10 preguntas, orden 1→10, sin `correctIndex`); POST con
   10, 4, 5, 7 y 8 correctas → nivel esperado en cada borde (respuestas correctas leídas de
   `placement_questions` en el test); 9 respuestas → 422; repetir → nueva fila en
   `placement_attempts` y nivel sobrescrito; un listener en `events` recibe `placement.completed` con
   `{ userId, level }`.

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un usuario con onboarding pide `GET /api/placement` **THE SYSTEM SHALL** devolver 10 preguntas del idioma que aprende, ordenadas por dificultad de 1 a 10 y sin el índice de la respuesta correcta.
2. **WHEN** `POST /api/placement` suma 0–4, 5–7 u 8–10 aciertos **THE SYSTEM SHALL** fijar `users.level` en `beginner`, `intermediate` o `advanced` respectivamente y fijar `placement_completed_at`.
3. **WHEN** `POST /api/placement` recibe una cantidad de respuestas distinta de 10 **THE SYSTEM SHALL** responder 422 `"VALIDATION_ERROR"`.
4. **WHEN** el test se repite **THE SYSTEM SHALL** recalcular y sobrescribir `users.level` e insertar una nueva fila en `placement_attempts`.
5. **WHEN** el test se completa **THE SYSTEM SHALL** emitir el evento de dominio `placement.completed` con `{ userId, level }`.

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                # expect: exit 0
npm run db:test:prepare                     # expect: exit 0
npm test -- server/test/placement.test.js   # expect: exit 0, 0 failed
npm test                                    # expect: exit 0, 0 failed
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 15: placement-api (E2-T6)"   # lo ejecuta el equipo, no el agente
git tag step-15-placement-api   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-15-placement-api   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 16 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-15-placement-api
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

### `E2-T7` — Pantalla del test de nivel

**Depends on:** `E2-T6`, `E2-T3` · **Priority:** p0 — metadato para recortes de alcance, no un orden de ejecución

Existe la pantalla del test de nivel (una pregunta por pantalla, resultado y repetición desde el perfil); cierra la épica con toda la suite E2E en verde. El spec lee las respuestas correctas directo de `placement_questions` con el `db` de `e2e/helpers.js`; la API nunca las expone.

**Files**
- `client/src/pages/placement/PlacementPage.jsx`
- `client/src/pages/profile/ProfilePage.jsx`
- `e2e/placement.spec.js`
- `client/src/i18n/es.json`
- `client/src/i18n/en.json`

**Implementación**

Pantalla del test de nivel. Último paso de la épica 02: su Verify corre toda la suite E2E.

1. **`client/src/pages/placement/PlacementPage.jsx`** — `route = { path: "/nivel", layout: "bare",
   guard: "onboarded" }`. Una pregunta por pantalla (`fieldset` + `legend` con el enunciado, 4
   radio buttons), progreso "Pregunta 3 de 10", botón "Siguiente" / "Ver resultado"; al final
   muestra el nivel ("Principiante", "Intermedio", "Avanzado") y el botón "Ir a Descubrir" (navega a
   `/descubrir` tras invalidar `["me"]`).
2. **`client/src/pages/profile/ProfilePage.jsx`** — agrega el link "Repetir test de nivel" a `/nivel`.
3. **`e2e/placement.spec.js`** (`test.afterAll(closeDb)`): usuario con `placed: false` →
   `goto("/descubrir")` → URL `/nivel`; responde las 10 eligiendo la opción correcta (leída de
   `placement_questions` con `db`) → se ve "Avanzado"; "Ir a Descubrir" → URL `/descubrir`; en
   `/perfil` "Repetir test de nivel" → URL `/nivel` y texto "Pregunta 1 de 10".
4. **`client/src/i18n/es.json` / `en.json`** — claves `placement.*` y `level.beginner` /
   `level.intermediate` / `level.advanced` (en: Beginner, Intermediate, Advanced).

`npm run format` y después el Verify.

**Acceptance**

Copiado tal cual del array `acceptance` de esta tarea en `tasks.json`. Cada uno se decide con un comando de abajo, en esta máquina, durante el build.

1. **WHEN** un usuario con onboarding y sin test abre `/descubrir` **THE SYSTEM SHALL** llevarlo a `/nivel`.
2. **WHEN** responde correctamente las 10 preguntas **THE SYSTEM SHALL** mostrar el nivel "Avanzado", y el botón "Ir a Descubrir" SHALL llevarlo a `/descubrir`.
3. **WHEN** en `/perfil` pulsa "Repetir test de nivel" **THE SYSTEM SHALL** llevarlo a `/nivel` mostrando "Pregunta 1 de 10".
4. **WHEN** corre `npm run test:e2e` completo al cerrar la épica **THE SYSTEM SHALL** salir con 0 (regresión de todos los specs anteriores).

**Verify** — cada comando, en orden, desde la raíz del proyecto. Cada uno sale con 0 cuando la tarea está bien; la tarea está hecha cuando el último sale con 0.

```bash
npm run lint                                # expect: exit 0
npm run db:test:prepare                     # expect: exit 0
npm run test:e2e -- e2e/placement.spec.js   # expect: exit 0, 0 failed
npm run db:test:prepare                     # expect: exit 0 (base limpia antes de la suite completa)
npm run test:e2e                            # expect: exit 0, 0 failed (toda la suite: regresión de la épica)
```

Estas líneas son el array `verify` de la tarea en `tasks.json`, una por línea, con el envoltorio de código de salida intacto.

**Checkpoint**

```bash
# Checkpoint humano (lo ejecuta el equipo, no el agente). El agente, con el Verify en verde, marca la
# tarea "done" en tasks.json, imprime estas líneas para el equipo y se DETIENE hasta que una persona diga que siga.
git add -A && git commit -m "step 16: placement-client (E2-T7)"   # lo ejecuta el equipo, no el agente
git tag step-16-placement-client   # lo ejecuta el equipo, no el agente
git rev-parse -q --verify refs/tags/step-16-placement-client   # expect: exit 0 (sólo lectura; el equipo lo corre tras el tag)
# rollback si el paso 17 sale mal (lo ejecuta el equipo, no el agente): git reset --hard step-16-placement-client
```

**El agente no ejecuta ninguna de estas líneas.** Cuando el último comando de Verify sale con 0, marca la tarea `done` en `tasks.json`, muestra estos comandos al equipo y espera a que una persona le diga que siga; el commit y el tag los corre el equipo. Antes de empezar el paso N+1, corré `git rev-parse -q --verify refs/tags/<checkpoint del paso N>` (sólo lectura). Si sale distinto de 0, pedile al equipo que haga el Checkpoint del paso N y esperá. No corras `/architect-next --start` del paso siguiente hasta que una persona lo diga. El tag es el punto de rollback y lo cuenta el gate final; sale del campo `checkpoint` de `tasks.json`, nunca se inventa.

---

## Epic acceptance

La épica está hecha cuando todas sus tareas están `done` **y**:

1. **WHEN** una persona verificada completa onboarding y test **THE SYSTEM SHALL** tener `onboarding_completed_at`, `placement_completed_at` y `level` no nulos.
2. **WHEN** el contenido sembrado pierde una combinación interés × idioma × nivel **THE SYSTEM SHALL** hacer fallar `server/test/content.test.js`.

```bash
npm run lint && npm run db:test:prepare && npm test
npm run test:e2e
```

Desde la raíz del proyecto. Ambos criterios se deciden con estos comandos.

## Pitfalls

- **Multer y el error 500** — un `MulterError` no trae `status`; sin el mapeo de `uploads.js` un archivo grande devuelve 500 en vez de 413.
- **`Intl.supportedValuesOf` y `UTC`** — algunas versiones no listan `UTC`; aceptalo explícitamente.
- **360 preguntas a mano** — escribilas por interés en tandas y corré `content.test.js` seguido; el test dice qué combinación falta.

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
