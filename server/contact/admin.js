import { Router } from "express";
import { z } from "zod";
import { requireAdmin } from "../auth/guards.js";
import { db } from "../db.js";
import { AppError, validate } from "../lib/http.js";

const idParams = z.object({ id: z.coerce.number().int().positive() });
const listQuery = z.object({
  status: z.enum(["new", "answered"]).default("new"),
  q: z.string().trim().max(100).optional(),
});

const iso = (value) => (value ? new Date(value).toISOString() : null);

// "%" y "_" de lo que escribe el admin se buscan como letras, no como comodines de ILIKE.
const likePattern = (text) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

function serializeContact(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    reason: row.reason,
    message: row.message,
    status: row.status,
    createdAt: iso(row.created_at),
    answeredAt: iso(row.answered_at),
    // Cuenta de quien escribió, si tenía la sesión iniciada, y admin que la marcó como respondida.
    user: row.user_id ? { id: row.user_id, displayName: row.user_name } : null,
    answeredBy: row.answered_by ? { id: row.answered_by, displayName: row.answered_name } : null,
  };
}

function contactsQuery() {
  return db("contacts as c")
    .leftJoin("users as u", "u.id", "c.user_id")
    .leftJoin("users as a", "a.id", "c.answered_by")
    .select("c.*", "u.display_name as user_name", "a.display_name as answered_name");
}

// Consultas de Contacto para el panel de administración: listar (nuevas o respondidas) con
// buscador por nombre, email, motivo o mensaje; marcarlas como respondidas y borrarlas.
export function createContactAdminRouter() {
  const router = Router();
  router.use(requireAdmin);

  router.get("/contacts", async (req, res) => {
    const { status, q } = validate(listQuery, req.query);
    const rows = await contactsQuery()
      .where("c.status", status)
      .modify((query) => {
        if (q) {
          const pattern = likePattern(q);
          query.where((inner) =>
            inner
              .whereRaw("c.name ilike ?", [pattern])
              .orWhereRaw("c.email ilike ?", [pattern])
              .orWhereRaw("c.reason ilike ?", [pattern])
              .orWhereRaw("c.message ilike ?", [pattern]),
          );
        }
      })
      .orderBy([
        { column: "c.created_at", order: "desc" },
        { column: "c.id", order: "desc" },
      ]);
    res.json({ data: rows.map(serializeContact) });
  });

  // Idempotente: marcar dos veces deja la fecha y el admin de la primera.
  router.post("/contacts/:id/answered", async (req, res) => {
    const { id } = validate(idParams, req.params);
    await db("contacts").where({ id, status: "new" }).update({
      status: "answered",
      answered_by: req.user.id,
      answered_at: db.fn.now(),
    });
    const row = await contactsQuery().where("c.id", id).first();
    if (!row) {
      throw new AppError(404, "NOT_FOUND", "Consulta no encontrada");
    }
    res.json({ data: serializeContact(row) });
  });

  router.delete("/contacts/:id", async (req, res) => {
    const { id } = validate(idParams, req.params);
    const deleted = await db("contacts").where({ id }).del();
    if (deleted === 0) {
      throw new AppError(404, "NOT_FOUND", "Consulta no encontrada");
    }
    res.json({ data: { id } });
  });

  return router;
}
