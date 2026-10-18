---
description: Convenciones de base de datos, migraciones, seeds y scripts
paths:
  - "db/**"
  - "server/db.js"
  - "knexfile.js"
  - "scripts/**"
---

# Base de datos

- Las migraciones se escriben a mano en `db/migrations/NNN_<nombre>.js` (3 dígitos, orden
  lexicográfico) exportando `up(knex)` y `down(knex)`. Nunca uses `knex migrate:make`: inventa
  nombres con timestamp que el blueprint no puede referenciar.
- Nunca edites una migración que ya corrió en algún entorno. Cambio de esquema = migración nueva.
- `down` deshace exactamente lo que hace `up`; `npm run db:rollback && npm run db:migrate` debe
  salir 0.
- Seeds idempotentes: `insert(...).onConflict("<clave estable>").merge()`. Correr `npm run db:seed`
  dos veces no cambia ningún conteo.
- Ids `bigserial` llegan como `number` (type parser 20 en `server/db.js`); columnas `date` llegan
  como string `YYYY-MM-DD` (type parser 1082). No los conviertas a mano.
- Toda consulta con input del usuario usa bindings (`?` o `:nombre`). Nada de interpolar strings.
- Transiciones que pueden competir (match mutuo, aceptar invitación, cerrar sesión) van en
  `db.transaction` y, si hace falta, `select pg_advisory_xact_lock(?, ?)` sobre el par de ids.
- `knexfile.js` y `scripts/*.js` cargan `.env` con `import "dotenv/config"` en la primera línea.
- Usuarios eliminados: soft-delete + anonimización (`status = 'deleted'`); nunca `DELETE FROM users`.
- La presencia y las invitaciones nunca se guardan en Postgres.
