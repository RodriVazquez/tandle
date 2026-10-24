import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import knex from "knex";
import knexConfig from "../knexfile.js";

// Da rol admin a una cuenta ya registrada. Es la única forma de crear admins: la web no puede
// promover a nadie. Códigos de salida: 0 promovido, 1 no existe, 2 uso incorrecto.
// Mensajes en ASCII para no depender del locale de la terminal.

export async function promoteAdmin(db, email) {
  const updated = await db("users")
    .whereRaw("lower(email) = ?", [String(email).trim().toLowerCase()])
    .update({ role: "admin", updated_at: db.fn.now() });
  return updated > 0;
}

const runDirectly = path.resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url);

if (runDirectly) {
  const email = process.argv[2];
  if (!email) {
    console.error("Uso: npm run admin:promote -- email");
    process.exit(2);
  }
  const db = knex(knexConfig);
  let code = 0;
  try {
    if (await promoteAdmin(db, email)) {
      console.log(`Usuario promovido a admin: ${email}`);
    } else {
      console.error(`No existe un usuario con el email ${email}`);
      code = 1;
    }
  } finally {
    await db.destroy();
  }
  process.exit(code);
}
