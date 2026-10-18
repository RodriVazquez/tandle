---
description: Convenciones de tests de servidor (Vitest + supertest) y E2E (Playwright)
paths:
  - "server/test/**"
  - "e2e/**"
---

# Tests

- Antes de correr tests: `npm run db:test:prepare` (crea/migra/siembra `tandem_test` y vacía
  usuarios). Los tests usan una base real, nunca mocks de knex.
- Cada archivo de test de servidor llama `await resetUserData()` en `beforeAll` y crea sus propios
  usuarios con `createUser()` de `server/test/helpers.js`. Ningún test depende de otro archivo.
- Para HTTP: `const app = createApp(deps)` + `loginAgent(app, user)`; toda request mutante lleva
  `.set(CLIENT_HEADER)`.
- Para sockets: `startRealtimeServer()`, `loginCookie(server.app, user)`, `connectSocket(url, cookie)`,
  `waitForEvent(socket, "evento")`; cerrá todo en `afterAll`.
- El SDK de Anthropic nunca se llama de verdad: `createApp({ aiClient: fake })` con
  `fake.messages.create = vi.fn(async () => respuesta)`.
- Los tiempos chicos de test vienen de `vitest.config.js` (`test.env`) y `playwright.config.js`
  (`webServer.env`). No los pises dentro de un test.
- Asserts de propiedades (“cada tabla existe”, “0 failed”), no conteos inventados. Los únicos
  conteos legítimos son los que el producto fija (12 intereses, 10 preguntas de nivel, 8 logros).
- E2E: `e2e/helpers.js` (viene del workspace, no se edita) crea usuarios con `createReadyUser`,
  matches con `createMatch`, contextos logueados con `loginContext` y lee tokens de mail con
  `latestMailToken`; cada spec llama `closeDb()` en `test.afterAll`. Los flujos de
  presencia/sesión usan **dos** contextos (`loginContext` dos veces), nunca uno compartido.
- Excepción única: `server/test/video-calls.test.js` fija `VIDEO_INVITE_TTL_SEC=2` con `vi.hoisted`
  (no está en `vitest.config.js`, que no se edita). Ningún test llama a Cloudflare: se inyecta `fetch`.
- La videollamada en E2E usa la cámara y el micrófono falsos de Chromium (`playwright.config.js`) y
  asserta `videoWidth > 0` y la insignia de calidad, nunca una resolución exacta.
- Un test que espera un error asserta el código exacto (`expect(res.status).toBe(422)` y
  `error.code`), nunca "algo distinto de 200".
