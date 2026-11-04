import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { anonymizeAccount } from "../auth/account.js";
import { db } from "../db.js";
import { CLIENT_HEADER, createUser, loginAgent, resetUserData } from "./helpers.js";

// Consulta insertada directo en la base.
async function insertContact(overrides = {}) {
  const inserted = await db("contacts")
    .insert({
      name: "Persona de prueba",
      email: "persona@example.test",
      reason: "Consulta",
      message: `Mensaje ${Date.now()} ${Math.random()}`,
      ...overrides,
    })
    .returning("*");
  return inserted[0];
}

describe("API de consultas de Contacto en el panel", () => {
  let app;
  let admin;
  let adminAgent;

  beforeAll(async () => {
    await resetUserData();
    app = createApp();
    admin = await createUser({ role: "admin", displayName: "Admin Contacto" });
    adminAgent = await loginAgent(app, admin);
  });

  it("anónimo recibe 401 y un usuario común 403 FORBIDDEN", async () => {
    const user = await createUser();
    const agent = await loginAgent(app, user);
    const contact = await insertContact();
    const routes = [
      ["get", "/api/admin/contacts"],
      ["post", `/api/admin/contacts/${contact.id}/answered`],
      ["delete", `/api/admin/contacts/${contact.id}`],
    ];
    for (const [method, path] of routes) {
      const anon = await request(app)[method](path).set(CLIENT_HEADER);
      expect(anon.status, path).toBe(401);
      expect(anon.body.error.code).toBe("UNAUTHENTICATED");
      const common = await agent[method](path).set(CLIENT_HEADER);
      expect(common.status, path).toBe(403);
      expect(common.body.error.code).toBe("FORBIDDEN");
    }
  });

  it("lista las nuevas con la cuenta de quien escribió y busca por nombre, email, motivo o mensaje", async () => {
    const tag = `busca${Date.now()}`;
    const user = await createUser({ displayName: "Lía Escribe" });
    const withUser = await insertContact({ user_id: user.id, message: `Hola ${tag}` });
    const byEmail = await insertContact({ email: `${tag}@example.test` });
    const other = await insertContact({ reason: "Otra cosa" });

    const all = await adminAgent.get("/api/admin/contacts");
    expect(all.status).toBe(200);
    const ids = all.body.data.map((row) => row.id);
    expect(ids).toEqual(expect.arrayContaining([withUser.id, byEmail.id, other.id]));
    const listed = all.body.data.find((row) => row.id === withUser.id);
    expect(listed).toMatchObject({
      status: "new",
      user: { id: user.id, displayName: "Lía Escribe" },
      answeredBy: null,
    });

    const found = await adminAgent.get(`/api/admin/contacts?q=${tag.toUpperCase()}`);
    expect(found.body.data.map((row) => row.id).sort()).toEqual([withUser.id, byEmail.id].sort());
    const percent = await adminAgent.get("/api/admin/contacts?q=%25");
    expect(percent.body.data).toEqual([]);

    const bad = await adminAgent.get("/api/admin/contacts?status=otra");
    expect(bad.status).toBe(422);
    expect(bad.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("marcar como respondida la pasa a la lista de respondidas, una sola vez", async () => {
    const contact = await insertContact();
    const res = await adminAgent
      .post(`/api/admin/contacts/${contact.id}/answered`)
      .set(CLIENT_HEADER);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      status: "answered",
      answeredBy: { id: admin.id, displayName: "Admin Contacto" },
    });
    const firstAt = res.body.data.answeredAt;
    expect(firstAt).not.toBeNull();

    const again = await adminAgent
      .post(`/api/admin/contacts/${contact.id}/answered`)
      .set(CLIENT_HEADER);
    expect(again.status).toBe(200);
    expect(again.body.data.answeredAt).toBe(firstAt);

    const fresh = await adminAgent.get("/api/admin/contacts");
    expect(fresh.body.data.map((row) => row.id)).not.toContain(contact.id);
    const answered = await adminAgent.get("/api/admin/contacts?status=answered");
    expect(answered.body.data.map((row) => row.id)).toContain(contact.id);

    const missing = await adminAgent.post("/api/admin/contacts/999999/answered").set(CLIENT_HEADER);
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe("NOT_FOUND");
  });

  it("borrar elimina la consulta y una segunda vez da 404", async () => {
    const contact = await insertContact();
    const res = await adminAgent.delete(`/api/admin/contacts/${contact.id}`).set(CLIENT_HEADER);
    expect(res.status).toBe(200);
    expect(await db("contacts").where({ id: contact.id }).first()).toBeUndefined();
    const again = await adminAgent.delete(`/api/admin/contacts/${contact.id}`).set(CLIENT_HEADER);
    expect(again.status).toBe(404);
    expect(again.body.error.code).toBe("NOT_FOUND");
  });

  it("al eliminar la cuenta, sus consultas quedan sin nombre ni email", async () => {
    const user = await createUser();
    const contact = await insertContact({ user_id: user.id, name: "Real", email: user.email });
    await db.transaction((trx) => anonymizeAccount(trx, user.id));
    const row = await db("contacts").where({ id: contact.id }).first();
    expect(row).toMatchObject({ user_id: user.id, name: "Usuario eliminado" });
    expect(row.email).not.toBe(user.email);
  });
});
