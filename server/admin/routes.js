import { Router } from "express";
import { z } from "zod";
import { requireAdmin, serializePublicUser } from "../auth/guards.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { AppError, validate } from "../lib/http.js";
import { iso, serializeMessage } from "../sessions/serialize.js";

const DETAIL_MESSAGES = 20;

const idParams = z.object({ id: z.coerce.number().int().positive() });
const listQuery = z.object({
  status: z.enum(["open", "resolved"]).default("open"),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.coerce.number().int().positive().optional(),
});
const actionSchema = z.object({ action: z.enum(["restore", "suspend"]) });
const planSchema = z.object({ plan: z.enum(["free", "plus"]) });
const userQuery = z.object({ email: z.string().trim().email() });

const RESOLUTION = { restore: "restored", suspend: "suspended" };
const NEW_STATUS = { restore: "active", suspend: "suspended" };

// Vista de cuenta para el panel: el admin sí ve email, estado y plan.
function serializeAdminUser(row) {
  return {
    ...serializePublicUser(row),
    email: row.email,
    status: row.status,
    role: row.role,
    plan: row.plan,
    createdAt: iso(row.created_at),
  };
}

function serializeReport(row) {
  return {
    id: row.id,
    reason: row.reason,
    details: row.details,
    status: row.status,
    resolution: row.resolution,
    resolvedBy: row.resolved_by,
    resolvedAt: iso(row.resolved_at),
    createdAt: iso(row.created_at),
  };
}

const summary = (id, name, email, status) => ({ id, displayName: name, email, status });

async function findReport(id) {
  const report = await db("reports").where({ id }).first();
  if (!report) {
    throw new AppError(404, "NOT_FOUND", "Reporte no encontrado");
  }
  return report;
}

// Sesiones entre las dos personas, en cualquier sentido de la invitación.
function pairSessionIds(a, b) {
  return db("tandem_sessions")
    .select("id")
    .where((q) =>
      q.where({ inviter_id: a, invitee_id: b }).orWhere({ inviter_id: b, invitee_id: a }),
    );
}

// Borra las filas de connect-pg-simple de un usuario: sus cookies dejan de valer.
async function destroySessionsOf(userId) {
  await db.raw(`delete from "session" where sess->>'userId' = ?`, [String(userId)]);
}

export function createAdminRouter() {
  const router = Router();
  router.use(requireAdmin);

  router.get("/reports", async (req, res) => {
    const query = validate(listQuery, req.query);
    const rows = await db("reports as r")
      .join("users as reporter", "reporter.id", "r.reporter_id")
      .join("users as reported", "reported.id", "r.reported_id")
      .where("r.status", query.status)
      .modify((q) => {
        if (query.before) {
          q.where("r.id", "<", query.before);
        }
      })
      .orderBy("r.id", "desc")
      .limit(query.limit)
      .select(
        "r.*",
        "reporter.display_name as reporter_name",
        "reporter.email as reporter_email",
        "reporter.status as reporter_status",
        "reported.display_name as reported_name",
        "reported.email as reported_email",
        "reported.status as reported_status",
      );
    res.json({
      data: rows.map((row) => ({
        ...serializeReport(row),
        reporter: summary(
          row.reporter_id,
          row.reporter_name,
          row.reporter_email,
          row.reporter_status,
        ),
        reported: summary(
          row.reported_id,
          row.reported_name,
          row.reported_email,
          row.reported_status,
        ),
      })),
    });
  });

  router.get("/reports/:id", async (req, res) => {
    const { id } = validate(idParams, req.params);
    const report = await findReport(id);
    const [reporter, reported] = await Promise.all([
      db("users").where({ id: report.reporter_id }).first(),
      db("users").where({ id: report.reported_id }).first(),
    ]);
    const sessionIds = pairSessionIds(report.reporter_id, report.reported_id);
    const [messages, call] = await Promise.all([
      db("session_messages as m")
        .join("users as u", "u.id", "m.sender_id")
        .whereIn("m.session_id", sessionIds)
        .orderBy([
          { column: "m.created_at", order: "desc" },
          { column: "m.id", order: "desc" },
        ])
        .limit(DETAIL_MESSAGES)
        .select("m.*", "u.display_name as sender_name"),
      db("video_calls")
        .whereIn("session_id", pairSessionIds(report.reporter_id, report.reported_id))
        .whereNotNull("started_at")
        .first("id"),
    ]);
    res.json({
      data: {
        report: {
          ...serializeReport(report),
          reporter: summary(reporter.id, reporter.display_name, reporter.email, reporter.status),
        },
        reportedUser: serializeAdminUser(reported),
        messages: messages.map(serializeMessage),
        hadVideoCall: Boolean(call),
      },
    });
  });

  // Restaurar o suspender al reportado resuelve todos sus reportes abiertos de una vez.
  router.post("/reports/:id/actions", async (req, res) => {
    const { id } = validate(idParams, req.params);
    const { action } = validate(actionSchema, req.body);
    const report = await findReport(id);
    const status = NEW_STATUS[action];

    const user = await db.transaction(async (trx) => {
      const current = await trx("users").where({ id: report.reported_id }).forUpdate().first();
      if (current.status === "deleted") {
        throw new AppError(404, "NOT_FOUND", "La cuenta ya no existe");
      }
      const updated = await trx("users")
        .where({ id: current.id })
        .update({ status, updated_at: trx.fn.now() })
        .returning("*");
      await trx("reports").where({ reported_id: current.id, status: "open" }).update({
        status: "resolved",
        resolution: RESOLUTION[action],
        resolved_by: req.user.id,
        resolved_at: trx.fn.now(),
      });
      return updated[0];
    });

    if (action === "suspend") {
      await destroySessionsOf(user.id);
    }
    // io.js actualiza la presencia y, si quedó suspendido, corta sus sockets abiertos.
    events.emit(EVENTS.USER_STATUS_CHANGED, { userId: user.id, status });
    const resolved = await db("reports").where({ id }).first();
    res.json({ data: { report: serializeReport(resolved), user: serializeAdminUser(user) } });
  });

  router.get("/users", async (req, res) => {
    const { email } = validate(userQuery, req.query);
    const rows = await db("users")
      .whereRaw("lower(email) = ?", [email.toLowerCase()])
      .whereNot({ status: "deleted" });
    res.json({ data: rows.map(serializeAdminUser) });
  });

  router.post("/users/:id/plan", async (req, res) => {
    const { id } = validate(idParams, req.params);
    const { plan } = validate(planSchema, req.body);
    const updated = await db("users")
      .where({ id })
      .whereNot({ status: "deleted" })
      .update({ plan, updated_at: db.fn.now() })
      .returning("*");
    if (updated.length === 0) {
      throw new AppError(404, "NOT_FOUND", "Persona no encontrada");
    }
    res.json({ data: serializeAdminUser(updated[0]) });
  });

  return router;
}
