import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { config } from "../config.js";
import { db } from "../db.js";
import { AppError, validate } from "../lib/http.js";
import { sendMail } from "../lib/mailer.js";

// Mismos límites que el formulario de client/src/pages/contact/ContactPage.jsx.
const contactSchema = z.object({
  name: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  reason: z.string().trim().min(1).max(100),
  message: z.string().trim().min(1).max(1000),
  // Campo trampa: invisible para las personas. Si viene con algo, lo llenó un bot.
  website: z.string().max(200).optional(),
});

const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

function contactMail({ name, email, reason, message }) {
  const subject = `[Contacto Tandle] ${reason}`;
  const text = `Nombre: ${name}\nEmail: ${email}\nMotivo: ${reason}\n\n${message}`;
  const html = [
    `<p><strong>Nombre:</strong> ${escapeHtml(name)}<br>`,
    `<strong>Email:</strong> ${escapeHtml(email)}<br>`,
    `<strong>Motivo:</strong> ${escapeHtml(reason)}</p>`,
    `<p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>`,
  ].join("");
  return { subject, text, html };
}

// Formulario público de Contacto: no pide sesión. Cada mensaje se guarda en la tabla contacts (con
// la cuenta de quien escribe si tenía la sesión iniciada; el admin las ve en el panel) y llega por
// mail a config.contact.toEmail con la dirección de quien escribe como "Responder a".
export function createContactRouter(deps = {}) {
  const router = Router();

  // Un limitador por router: cada createApp tiene su propio contador.
  const contactLimiter = rateLimit({
    windowMs: config.contact.rateLimitWindowMs,
    limit: deps.contactRateLimitMax ?? config.contact.rateLimitMax,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new AppError(429, "RATE_LIMITED", "Demasiados mensajes. Probá en un rato.")),
  });

  router.post("/contact", contactLimiter, async (req, res) => {
    const body = validate(contactSchema, req.body);
    // Al bot se le responde igual que a una persona, así no se entera de que lo descartamos.
    if (!body.website) {
      await db("contacts").insert({
        user_id: req.user?.id ?? null,
        name: body.name,
        email: body.email,
        reason: body.reason,
        message: body.message,
      });
      await sendMail({ to: config.contact.toEmail, replyTo: body.email, ...contactMail(body) });
    }
    res.status(202).json({ data: { sent: true } });
  });

  return router;
}
