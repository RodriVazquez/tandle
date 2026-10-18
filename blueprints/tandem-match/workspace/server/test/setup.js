import "dotenv/config";
import { afterAll } from "vitest";

// Cada modulo que abre un recurso (pool de knex, pool de sesiones, servidor) registra su
// cierre en globalThis.tandemClosers. Asi ningun archivo de test deja handles abiertos.
afterAll(async () => {
  const closers = globalThis.tandemClosers ?? [];
  globalThis.tandemClosers = [];
  await Promise.all(closers.map((close) => close()));
});
