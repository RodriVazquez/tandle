---
description: Contratos de la API HTTP de Express
paths:
  - "server/**/*.js"
---

# API HTTP

- Base `/api`. Respuesta exitosa: `{ "data": ... }`. Error: `{ "error": { "code", "message",
  "details"? } }`. Nunca otra forma.
- Códigos: 400 `BAD_REQUEST`/`TOKEN_INVALID`, 401 `UNAUTHENTICATED`/`INVALID_CREDENTIALS`, 403
  `FORBIDDEN`/`EMAIL_NOT_VERIFIED`/`ONBOARDING_REQUIRED`/`PLACEMENT_REQUIRED`/
  `ACCOUNT_SUSPENDED`/`CSRF_HEADER_MISSING`/`VOICE_LOCKED`, 404 `NOT_FOUND`, 409
  `EMAIL_TAKEN`/`ALREADY_DECIDED`/`AI_SESSION_CLOSED`/`SESSION_ENDED`, 413 `PAYLOAD_TOO_LARGE`, 415
  `UNSUPPORTED_MEDIA`, 422 `VALIDATION_ERROR`/`UNDERAGE`, 429 `RATE_LIMITED`/`LIMIT_REACHED`, 500
  `INTERNAL`, 503 `AI_UNAVAILABLE`/`DB_UNAVAILABLE`.
- Cada handler: guardas (`requireAuth`, `requireVerified`, `requireOnboarded`, `requirePlaced`,
  `requireAdmin`) → `validate(schema, req.body)` → lógica → `res.json({ data })`.
- Express 5 propaga errores async solo: no envuelvas handlers en try/catch para reenviar.
- Toda request no-GET a `/api` exige `X-Tandem-Client: 1` (defensa CSRF junto con
  `SameSite=Lax`). El cliente lo manda en `client/src/lib/api.js`.
- Los routers se montan en `server/app.js` antes del 404 JSON de `/api` y antes del fallback del SPA.
- Nunca devuelvas `password_hash`, tokens ni `email` de otro usuario. Serializá con
  `serializeUser` (propio) o `serializePublicUser` (ajeno).
- Las subidas pasan por multer con `limits.fileSize = 2 MB` y verificación de tipo; los archivos se
  sirven sólo por rutas con guarda, nunca con `express.static`.
- Al terminar algo relevante, emití el evento de dominio en `server/lib/events.js`.
