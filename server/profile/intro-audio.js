import { z } from "zod";
import { requireAuth, requireVerified, serializeUser } from "../auth/guards.js";
import { config } from "../config.js";
import { db } from "../db.js";
import { AppError, validate } from "../lib/http.js";
import {
  absoluteUploadPath,
  audioExtension,
  deleteUpload,
  saveUpload,
  voiceUpload,
} from "../lib/uploads.js";
import { isBlockedEitherWay, isVisibleAccount } from "../safety/visibility.js";

// Audio de presentación del perfil: opcional, hasta config.uploads.maxIntroMs. Mismos formatos y
// tope de tamaño que las notas de voz.
const introBody = z.object({
  durationMs: z.coerce.number().int().min(1).max(config.uploads.maxIntroMs),
});
const userIdSchema = z.object({ id: z.coerce.number().int().positive() });

const notFound = () => new AppError(404, "NOT_FOUND", "Audio no encontrado");

async function interestIdsOf(userId) {
  return db("user_interests")
    .where({ user_id: userId })
    .orderBy("interest_id")
    .pluck("interest_id");
}

// Duración del audio de cada usuario que tiene uno: Map<userId, durationMs>. Para listas (feed)
// que arman su propio formato y no pasan por serializePublicUser.
export async function introAudioMsByUser(userIds) {
  if (userIds.length === 0) {
    return new Map();
  }
  const rows = await db("users")
    .whereIn("id", userIds)
    .whereNotNull("intro_audio_path")
    .select("id", "intro_audio_duration_ms");
  return new Map(rows.map((row) => [row.id, row.intro_audio_duration_ms]));
}

// Lo escucha el dueño, un admin, o cualquiera logueado que pueda ver a esa persona: cuenta activa
// y sin bloqueo en ningún sentido. En cualquier otro caso, 404 (no revela por qué).
async function assertCanListen(viewer, target) {
  if (viewer.id === target.id || viewer.role === "admin") {
    return;
  }
  if (!isVisibleAccount(target) || (await isBlockedEitherWay(db, viewer.id, target.id))) {
    throw notFound();
  }
}

export function registerIntroAudioRoutes(router) {
  router.post("/me/intro-audio", requireVerified, voiceUpload, async (req, res) => {
    if (!req.file) {
      throw new AppError(422, "VALIDATION_ERROR", "Datos inválidos", {
        audio: ["Falta el audio"],
      });
    }
    const extension = audioExtension(req.file.mimetype);
    if (!extension) {
      throw new AppError(415, "UNSUPPORTED_MEDIA", "El audio debe ser webm, ogg o mp4");
    }
    const { durationMs } = validate(introBody, req.body);
    const relative = await saveUpload("intro", req.file.buffer, extension);
    const previous = req.user.intro_audio_path;
    const updated = await db("users")
      .where({ id: req.user.id })
      .update({
        intro_audio_path: relative,
        intro_audio_mime: req.file.mimetype.split(";")[0].trim().toLowerCase(),
        intro_audio_duration_ms: durationMs,
        updated_at: db.fn.now(),
      })
      .returning("*");
    await deleteUpload(previous);
    res.json({ data: { user: serializeUser(updated[0], await interestIdsOf(req.user.id)) } });
  });

  router.delete("/me/intro-audio", requireVerified, async (req, res) => {
    const previous = req.user.intro_audio_path;
    const updated = await db("users")
      .where({ id: req.user.id })
      .update({
        intro_audio_path: null,
        intro_audio_mime: null,
        intro_audio_duration_ms: null,
        updated_at: db.fn.now(),
      })
      .returning("*");
    await deleteUpload(previous);
    res.json({ data: { user: serializeUser(updated[0], await interestIdsOf(req.user.id)) } });
  });

  router.get("/users/:id/intro-audio", requireAuth, async (req, res) => {
    const { id } = validate(userIdSchema, req.params);
    const target = await db("users").where({ id }).whereNot({ status: "deleted" }).first();
    if (!target?.intro_audio_path) {
      throw notFound();
    }
    await assertCanListen(req.user, target);
    res.type(target.intro_audio_mime);
    // Sin caché compartida: al volver a grabar, la misma URL tiene que traer el audio nuevo.
    res.set("Cache-Control", "private, no-cache");
    res.sendFile(absoluteUploadPath(target.intro_audio_path));
  });
}
