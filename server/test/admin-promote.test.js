import { spawnSync } from "node:child_process";
import { beforeAll, describe, expect, it } from "vitest";
import { promoteAdmin } from "../../scripts/admin-promote.js";
import { db } from "../db.js";
import { createUser, resetUserData } from "./helpers.js";

// El proceso hijo hereda NODE_ENV=test: knexfile.js usa DATABASE_URL_TEST.
function runScript(args) {
  return spawnSync(process.execPath, ["scripts/admin-promote.js", ...args], { encoding: "utf8" });
}

const roleOf = async (user) => (await db("users").where({ id: user.id }).first()).role;

describe("promoción de admins por CLI", () => {
  beforeAll(async () => {
    await resetUserData();
  });

  it("promoteAdmin promueve a un usuario existente sin importar mayúsculas", async () => {
    const user = await createUser();
    expect(await roleOf(user)).toBe("user");
    expect(await promoteAdmin(db, user.email.toUpperCase())).toBe(true);
    expect(await roleOf(user)).toBe("admin");
  });

  it("con un email inexistente devuelve false y no cambia filas", async () => {
    const before = await db("users").where({ role: "admin" }).count({ n: "*" }).first();
    expect(await promoteAdmin(db, "nadie@example.invalid")).toBe(false);
    const after = await db("users").where({ role: "admin" }).count({ n: "*" }).first();
    expect(after.n).toBe(before.n);
  });

  it("el script sale con 1 si el email no existe", () => {
    const result = runScript(["nobody@example.invalid"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("No existe un usuario con el email nobody@example.invalid");
  });

  it("el script sale con 2 sin argumento", () => {
    const result = runScript([]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Uso: npm run admin:promote -- email");
  });

  it("el script promueve y sale con 0", async () => {
    const user = await createUser();
    const result = runScript([user.email]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`Usuario promovido a admin: ${user.email}`);
    expect(await roleOf(user)).toBe("admin");
  });
});
