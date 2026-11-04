import { spawnSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedDemo } from "../../scripts/seed-demo.js";
import { db } from "../db.js";
import { resetUserData } from "./helpers.js";

describe("seed de usuarios demo", () => {
  beforeAll(async () => {
    await resetUserData();
  });

  // Los demo tienen intereses que otros specs usan para aislarse (p. ej. "nature" en
  // e2e/discover.spec.js): si quedan en la base, `npm run ci` depende del orden de los archivos.
  afterAll(async () => {
    await resetUserData();
  });

  it("dos corridas dejan exactamente 6 usuarios listos, 3 por idioma nativo", async () => {
    await seedDemo(db, "demo-test-pass");
    await seedDemo(db, "demo-test-pass");
    const rows = await db("users").where("email", "like", "%@tandle.demo");
    expect(rows).toHaveLength(6);
    expect(rows.filter((row) => row.native_language === "es")).toHaveLength(3);
    expect(rows.filter((row) => row.native_language === "en")).toHaveLength(3);
    for (const row of rows) {
      expect(row.email_verified_at, row.email).not.toBeNull();
      expect(row.onboarding_completed_at, row.email).not.toBeNull();
      expect(row.placement_completed_at, row.email).not.toBeNull();
      const interests = await db("user_interests").where({ user_id: row.id });
      expect(interests, row.email).toHaveLength(4);
    }
  });

  it("también deja listas una cuenta admin y una Plus, sin tocar el rol ni el plan de las demo", async () => {
    await seedDemo(db, "demo-test-pass");
    await db("users").where({ email: "demo2@tandle.demo" }).update({ plan: "plus" });
    await seedDemo(db, "demo-test-pass");
    const staff = await db("users").where("email", "like", "%@tandle.test").orderBy("email");
    expect(staff.map((row) => [row.email, row.role, row.plan])).toEqual([
      ["admin@tandle.test", "admin", "free"],
      ["plus@tandle.test", "user", "plus"],
    ]);
    for (const row of staff) {
      expect(row.placement_completed_at, row.email).not.toBeNull();
    }
    const demo2 = await db("users").where({ email: "demo2@tandle.demo" }).first();
    expect(demo2.plan).toBe("plus");
  });

  it("renombra los demo de una base vieja (@tandem.demo) en vez de duplicarlos", async () => {
    await resetUserData();
    await seedDemo(db, "demo-test-pass");
    await db("users")
      .where("email", "like", "%@tandle.demo")
      .update({ email: db.raw("replace(email, '@tandle.demo', '@tandem.demo')") });
    await seedDemo(db, "demo-test-pass");
    expect(await db("users").where("email", "like", "%@tandem.demo")).toHaveLength(0);
    expect(await db("users").where("email", "like", "%@tandle.demo")).toHaveLength(6);
  });

  it("sin DEMO_PASSWORD sale con 1 y no se conecta a la base", () => {
    const result = spawnSync(process.execPath, ["scripts/seed-demo.js"], {
      env: { ...process.env, DEMO_PASSWORD: "" },
      encoding: "utf8",
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Falta DEMO_PASSWORD");
  });
});
