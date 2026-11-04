import request from "supertest";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { CLIENT_HEADER, createMatch, createUser, loginAgent, resetUserData } from "./helpers.js";

const MINUTE = 60_000;

// Sesión terminada entre dos personas, insertada directo en la base.
async function insertSession(inviter, invitee, startedAt) {
  const matchRow = await db("matches")
    .where({
      user_a_id: Math.min(inviter.id, invitee.id),
      user_b_id: Math.max(inviter.id, invitee.id),
    })
    .first();
  const matchId = matchRow?.id ?? (await createMatch(inviter, invitee));
  const start = new Date(startedAt);
  const inserted = await db("tandem_sessions")
    .insert({
      match_id: matchId,
      inviter_id: inviter.id,
      invitee_id: invitee.id,
      first_language: "es",
      second_language: "en",
      started_at: start,
      phase_switch_at: new Date(start.getTime() + 7 * MINUTE),
      scheduled_end_at: new Date(start.getTime() + 15 * MINUTE),
      ended_at: new Date(start.getTime() + 15 * MINUTE),
      end_reason: "completed",
    })
    .returning("id");
  return inserted[0].id;
}

async function insertReport(reporter, reported, reason = "spam") {
  const inserted = await db("reports")
    .insert({ reporter_id: reporter.id, reported_id: reported.id, reason })
    .returning("id");
  await db("users").where({ id: reported.id }).update({ status: "hidden" });
  return inserted[0].id;
}

const statusOf = async (user) => (await db("users").where({ id: user.id }).first()).status;
const sessionRowsOf = async (user) =>
  (await db.raw(`select sid from "session" where sess->>'userId' = ?`, [String(user.id)])).rows;

describe("API del panel de administración", () => {
  let app;
  let admin;
  let adminAgent;
  const statusEvents = [];
  const onStatus = (payload) => statusEvents.push(payload);

  beforeAll(async () => {
    await resetUserData();
    app = createApp();
    admin = await createUser({ role: "admin", displayName: "Admin" });
    adminAgent = await loginAgent(app, admin);
    events.on(EVENTS.USER_STATUS_CHANGED, onStatus);
    return () => events.off(EVENTS.USER_STATUS_CHANGED, onStatus);
  });

  afterEach(() => {
    statusEvents.length = 0;
  });

  it("anónimo recibe 401 y un usuario común 403 FORBIDDEN en todas las rutas", async () => {
    const user = await createUser();
    const agent = await loginAgent(app, user);
    const routes = [
      ["get", "/api/admin/reports"],
      ["get", "/api/admin/reports/1"],
      ["post", "/api/admin/reports/1/actions"],
      ["get", "/api/admin/users?q=a"],
      ["post", `/api/admin/users/${user.id}/plan`],
      ["delete", `/api/admin/users/${user.id}`],
    ];
    for (const [method, path] of routes) {
      const anon = await request(app)[method](path).set(CLIENT_HEADER).send({});
      expect(anon.status, path).toBe(401);
      expect(anon.body.error.code).toBe("UNAUTHENTICATED");
      const common = await agent[method](path).set(CLIENT_HEADER).send({});
      expect(common.status, path).toBe(403);
      expect(common.body.error.code).toBe("FORBIDDEN");
    }
  });

  it("lista reportes abiertos y el detalle trae a lo sumo 20 mensajes del par", async () => {
    const reporter = await createUser({ native: "es", learning: "en", displayName: "Rita" });
    const reported = await createUser({ native: "en", learning: "es", displayName: "Raúl" });
    const other = await createUser({ native: "en", learning: "es" });
    const base = Date.now() - 60 * MINUTE;
    const first = await insertSession(reporter, reported, base);
    const second = await insertSession(reported, reporter, base + 20 * MINUTE);
    const unrelated = await insertSession(reporter, other, base + 40 * MINUTE);
    const rows = [];
    for (let i = 0; i < 25; i += 1) {
      rows.push({
        session_id: i < 12 ? first : second,
        sender_id: i % 2 === 0 ? reporter.id : reported.id,
        kind: "text",
        body: `mensaje ${i}`,
        created_at: new Date(base + i * 1000),
      });
    }
    rows.push({ session_id: unrelated, sender_id: other.id, kind: "text", body: "ajeno" });
    await db("session_messages").insert(rows);
    const reportId = await insertReport(reporter, reported, "harassment");

    const list = await adminAgent.get("/api/admin/reports");
    expect(list.status).toBe(200);
    const item = list.body.data.find((row) => row.id === reportId);
    expect(item).toMatchObject({
      reason: "harassment",
      status: "open",
      reporter: { id: reporter.id, displayName: "Rita" },
      reported: { id: reported.id, displayName: "Raúl", status: "hidden" },
    });
    const resolvedList = await adminAgent.get("/api/admin/reports?status=resolved");
    expect(resolvedList.body.data.map((row) => row.id)).not.toContain(reportId);
    expect((await adminAgent.get("/api/admin/reports?limit=1")).body.data).toHaveLength(1);
    expect((await adminAgent.get("/api/admin/reports?limit=101")).status).toBe(422);

    const detail = await adminAgent.get(`/api/admin/reports/${reportId}`);
    expect(detail.status).toBe(200);
    const { report, reportedUser, messages, hadVideoCall } = detail.body.data;
    expect(report).toMatchObject({ id: reportId, reason: "harassment", status: "open" });
    expect(reportedUser).toMatchObject({ id: reported.id, displayName: "Raúl", status: "hidden" });
    expect(reportedUser).not.toHaveProperty("password_hash");
    expect(messages).toHaveLength(20);
    expect(messages[0].body).toBe("mensaje 24");
    expect(messages[19].body).toBe("mensaje 5");
    expect(messages.map((m) => m.body)).not.toContain("ajeno");
    expect(hadVideoCall).toBe(false);

    expect((await adminAgent.get("/api/admin/reports/999999")).status).toBe(404);
  });

  it("hadVideoCall es true si el par tuvo una videollamada que llegó a empezar", async () => {
    const reporter = await createUser({ native: "es", learning: "en" });
    const reported = await createUser({ native: "en", learning: "es" });
    const sessionId = await insertSession(reporter, reported, Date.now() - 30 * MINUTE);
    await db("video_calls").insert({
      session_id: sessionId,
      proposer_id: reported.id,
      status: "ended",
      started_at: new Date(Date.now() - 25 * MINUTE),
      ended_at: new Date(Date.now() - 20 * MINUTE),
      end_reason: "reported",
    });
    const reportId = await insertReport(reporter, reported, "recorded_without_consent");
    const detail = await adminAgent.get(`/api/admin/reports/${reportId}`);
    expect(detail.body.data.hadVideoCall).toBe(true);
  });

  it("restore deja al reportado active y resuelve todos sus reportes abiertos", async () => {
    const reported = await createUser();
    const reporters = [await createUser(), await createUser()];
    const ids = [];
    for (const reporter of reporters) {
      ids.push(await insertReport(reporter, reported));
    }
    expect(await statusOf(reported)).toBe("hidden");

    const res = await adminAgent
      .post(`/api/admin/reports/${ids[0]}/actions`)
      .set(CLIENT_HEADER)
      .send({ action: "restore" });
    expect(res.status).toBe(200);
    expect(res.body.data.user.status).toBe("active");
    expect(await statusOf(reported)).toBe("active");
    const reports = await db("reports").whereIn("id", ids);
    for (const row of reports) {
      expect(row).toMatchObject({
        status: "resolved",
        resolution: "restored",
        resolved_by: admin.id,
      });
      expect(row.resolved_at).not.toBeNull();
    }
    expect(statusEvents).toContainEqual({ userId: reported.id, status: "active" });

    const bad = await adminAgent
      .post(`/api/admin/reports/${ids[0]}/actions`)
      .set(CLIENT_HEADER)
      .send({ action: "ban" });
    expect(bad.status).toBe(422);
    expect(bad.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("suspend deja suspended, borra sus sesiones y el próximo login da 403", async () => {
    const reporter = await createUser();
    const reported = await createUser();
    const reportedAgent = await loginAgent(app, reported);
    expect((await sessionRowsOf(reported)).length).toBeGreaterThan(0);
    const reportId = await insertReport(reporter, reported, "inappropriate");

    const res = await adminAgent
      .post(`/api/admin/reports/${reportId}/actions`)
      .set(CLIENT_HEADER)
      .send({ action: "suspend" });
    expect(res.status).toBe(200);
    expect(await statusOf(reported)).toBe("suspended");
    expect(await sessionRowsOf(reported)).toHaveLength(0);
    const row = await db("reports").where({ id: reportId }).first();
    expect(row).toMatchObject({ status: "resolved", resolution: "suspended" });
    expect(statusEvents).toContainEqual({ userId: reported.id, status: "suspended" });

    // La cookie vieja ya no autentica y un login nuevo se rechaza.
    expect((await reportedAgent.get("/api/auth/me")).status).toBe(401);
    const login = await request(app)
      .post("/api/auth/login")
      .set(CLIENT_HEADER)
      .send({ email: reported.email, password: reported.password });
    expect(login.status).toBe(403);
    expect(login.body.error.code).toBe("ACCOUNT_SUSPENDED");
    // La sesión del admin sigue viva.
    expect((await adminAgent.get("/api/admin/reports")).status).toBe(200);
  });

  it("busca por parte del email o del nombre y trae todas las coincidencias", async () => {
    const tag = `busq${Date.now()}`;
    const byEmail = await createUser({ email: `${tag}-uno@example.test`, displayName: "Zoe" });
    const byName = await createUser({ displayName: `Ana ${tag.toUpperCase()}` });
    const gone = await createUser({ email: `${tag}-tres@example.test` });
    await db("users").where({ id: gone.id }).update({ status: "deleted" });
    await createUser({ email: "otra_cosa@example.test" });

    const found = await adminAgent.get(`/api/admin/users?q=${tag.toUpperCase()}`);
    expect(found.status).toBe(200);
    expect(found.body.data.map((row) => row.id).sort()).toEqual([byEmail.id, byName.id].sort());
    expect(found.body.data[0]).toMatchObject({ email: expect.any(String), plan: "free" });

    // "_" y "%" son letras: "a_c" no encuentra "abc", y "%" solo no trae a todos.
    const abc = await createUser({ email: `${tag}abc@example.test` });
    const literal = await adminAgent.get(`/api/admin/users?q=${tag}a_c`);
    expect(literal.body.data.map((row) => row.id)).not.toContain(abc.id);
    const percent = await adminAgent.get("/api/admin/users?q=%25");
    expect(percent.body.data).toEqual([]);

    const empty = await adminAgent.get("/api/admin/users?q=%20");
    expect(empty.status).toBe(422);
    expect(empty.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("asigna plan plus y de vuelta free", async () => {
    const user = await createUser();

    for (const plan of ["plus", "free"]) {
      const res = await adminAgent
        .post(`/api/admin/users/${user.id}/plan`)
        .set(CLIENT_HEADER)
        .send({ plan });
      expect(res.status).toBe(200);
      expect(res.body.data.plan).toBe(plan);
      expect((await db("users").where({ id: user.id }).first()).plan).toBe(plan);
    }
    const bad = await adminAgent
      .post(`/api/admin/users/${user.id}/plan`)
      .set(CLIENT_HEADER)
      .send({ plan: "gold" });
    expect(bad.status).toBe(422);
    const missing = await adminAgent
      .post("/api/admin/users/999999/plan")
      .set(CLIENT_HEADER)
      .send({ plan: "plus" });
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe("NOT_FOUND");
  });

  it("elimina una cuenta desde el panel: la anonimiza, corta su sesión y resuelve sus reportes", async () => {
    const reporter = await createUser();
    const target = await createUser({ displayName: "Borrable" });
    const targetAgent = await loginAgent(app, target);
    const reportId = await insertReport(reporter, target);

    const res = await adminAgent.delete(`/api/admin/users/${target.id}`).set(CLIENT_HEADER);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: target.id, status: "deleted" });
    const row = await db("users").where({ id: target.id }).first();
    expect(row).toMatchObject({ status: "deleted", display_name: "Usuario eliminado", bio: null });
    expect(row.email).not.toBe(target.email);
    expect(row.deleted_at).not.toBeNull();
    expect(await sessionRowsOf(target)).toHaveLength(0);
    expect((await targetAgent.get("/api/auth/me")).status).toBe(401);
    const report = await db("reports").where({ id: reportId }).first();
    expect(report).toMatchObject({
      status: "resolved",
      resolution: "deleted",
      resolved_by: admin.id,
    });
    expect(statusEvents).toContainEqual({ userId: target.id, status: "deleted" });

    const again = await adminAgent.delete(`/api/admin/users/${target.id}`).set(CLIENT_HEADER);
    expect(again.status).toBe(404);
    expect(again.body.error.code).toBe("NOT_FOUND");
    const missing = await adminAgent.delete("/api/admin/users/999999").set(CLIENT_HEADER);
    expect(missing.status).toBe(404);
  });

  it("no deja eliminar la cuenta de un administrador", async () => {
    const other = await createUser({ role: "admin" });
    for (const target of [other, admin]) {
      const res = await adminAgent.delete(`/api/admin/users/${target.id}`).set(CLIENT_HEADER);
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
      expect(await statusOf(target)).toBe("active");
    }
  });

  it("delete desde un reporte elimina al reportado y resuelve sus reportes como deleted", async () => {
    const reporter = await createUser();
    const reported = await createUser();
    const first = await insertReport(reporter, reported);
    const second = await insertReport(await createUser(), reported, "harassment");

    const res = await adminAgent
      .post(`/api/admin/reports/${first}/actions`)
      .set(CLIENT_HEADER)
      .send({ action: "delete" });
    expect(res.status).toBe(200);
    expect(res.body.data.user.status).toBe("deleted");
    expect(res.body.data.report).toMatchObject({ status: "resolved", resolution: "deleted" });
    expect(await statusOf(reported)).toBe("deleted");
    const other = await db("reports").where({ id: second }).first();
    expect(other).toMatchObject({ status: "resolved", resolution: "deleted" });
    const login = await request(app)
      .post("/api/auth/login")
      .set(CLIENT_HEADER)
      .send({ email: reported.email, password: reported.password });
    expect(login.status).toBe(401);
  });

  it("un admin no puede suspenderse a sí mismo desde un reporte en su contra", async () => {
    const reportId = await insertReport(await createUser(), admin);
    const res = await adminAgent
      .post(`/api/admin/reports/${reportId}/actions`)
      .set(CLIENT_HEADER)
      .send({ action: "suspend" });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
    expect(await statusOf(admin)).toBe("hidden");
    const restore = await adminAgent
      .post(`/api/admin/reports/${reportId}/actions`)
      .set(CLIENT_HEADER)
      .send({ action: "restore" });
    expect(restore.status).toBe(200);
    expect(await statusOf(admin)).toBe("active");
  });
});
