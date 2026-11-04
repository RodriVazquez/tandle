import "dotenv/config";
import { afterAll } from "vitest";

// Cada modulo que abre un recurso (pool de knex, pool de sesiones, servidor) registra su
// cierre en globalThis.tandleClosers. Asi ningun archivo de test deja handles abiertos.
afterAll(async () => {
  const closers = globalThis.tandleClosers ?? [];
  globalThis.tandleClosers = [];
  await Promise.all(closers.map((close) => close()));
});
