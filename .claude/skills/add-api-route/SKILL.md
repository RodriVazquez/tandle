---
name: add-api-route
description: Agregar o cambiar un endpoint HTTP de Tandem Match (Express 5 + zod + knex). Usar cuando
  pidan "nueva ruta", "endpoint", "agregar API", "POST/GET/PATCH /api/...", o cambiar validación,
  guardas o códigos de error de una ruta existente.
---

# Agregar una ruta de API

## Cuándo usarla
- Un paso del build pide un endpoint nuevo bajo `/api`.
- Hay que cambiar la validación, la guarda o el código de error de un endpoint.

## Pasos
1. Ubicá el dominio: `server/<dominio>/routes.js` (auth, profile, placement, matching, friends,
   sessions, safety, admin, flashcards, ai, progress). Si no existe, crealo exportando
   `export function createXRouter(deps) { const router = express.Router(); ...; return router; }`.
2. Definí el esquema zod del body/query/params arriba del handler y validá con
   `validate(schema, req.body)` de `server/lib/http.js`.
3. Encadená las guardas de `server/auth/guards.js` en este orden: `requireAuth`, `requireVerified`,
   `requireOnboarded`, `requirePlaced`, `requireAdmin` (sólo las que apliquen).
4. Lanzá errores con `throw new AppError(status, "CODIGO", "mensaje")` usando sólo códigos de la
   tabla de §5 del blueprint. Respondé `res.status(s).json({ data })`.
5. Montá el router en `server/app.js` antes del 404 JSON de `/api`.
6. Escribí el test en `server/test/<dominio>.test.js`: `resetUserData()` en `beforeAll`, usuarios
   con `createUser()`, requests con `loginAgent()` y `.set(CLIENT_HEADER)` en las mutantes. Cubrí el
   caso feliz y al menos un error con su `error.code` exacto.

## Verificar
```bash
npm run format && npm run lint                               # expect: exit 0
npm run db:test:prepare && npm test -- server/test/<dominio>.test.js   # expect: exit 0, 0 failed
```

## No hacer
- No leas `process.env` en el router: usá `config` de `server/config.js`.
- No devuelvas filas crudas de `users` (traen `password_hash`): usá los serializadores.
- No olvides el header `X-Tandem-Client` en los tests de requests mutantes (da 403).
