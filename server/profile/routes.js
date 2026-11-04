import { randomBytes } from "node:crypto";
import path from "node:path";
import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireVerified, serializeUser } from "../auth/guards.js";
import { config } from "../config.js";
import { db } from "../db.js";
import { EVENTS, events } from "../lib/events.js";
import { AppError, validate } from "../lib/http.js";
import {
  absoluteUploadPath,
  avatarUpload,
  deleteUpload,
  saveUpload,
  sniffImage,
} from "../lib/uploads.js";
import { registerIntroAudioRoutes } from "./intro-audio.js";

const deleteAccountSchema = z.object({ password: z.string().min(1).max(200) });

const MIN_INTERESTS = 3;
const MAX_INTERESTS = 8;

const EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MIME_BY_EXT = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Intl.supportedValuesOf("timeZone") usa los nombres canónicos viejos de ICU: no lista "UTC" ni
// "America/Argentina/Buenos_Aires", que es lo que reportan los navegadores. Se valida creando un
// formateador: acepta cualquier zona IANA (alias incluidos) y rechaza las inventadas.
function isKnownTimezone(value) {
  if (value === "UTC") {
    return true;
  }
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(40).optional(),
  nativeLanguage: z.string().min(2).max(5).optional(),
  learningLanguage: z.string().min(2).max(5).optional(),
  interestIds: z
    .array(z.number().int().positive())
    .min(MIN_INTERESTS)
    .max(MAX_INTERESTS)
    .refine((ids) => new Set(ids).size === ids.length, "Intereses repetidos")
    .optional(),
  bio: z.string().trim().max(160).nullable().optional(),
  avatarPreset: z.string().min(1).max(40).optional(),
  timezone: z.string().max(64).refine(isKnownTimezone, "Zona horaria desconocida").optional(),
  theme: z.enum(["system", "light", "dark"]).optional(),
  uiLanguage: z.enum(["es", "en"]).optional(),
});

const userIdSchema = z.object({ id: z.coerce.number().int().positive() });

function invalid(field, message) {
  return new AppError(422, "VALIDATION_ERROR", "Datos inválidos", { [field]: [message] });
}

// Comprueba contra el catálogo los valores que el esquema zod no puede conocer.
async function checkCatalog(body) {
  for (const field of ["nativeLanguage", "learningLanguage"]) {
    if (body[field] && !(await db("languages").where({ code: body[field] }).first())) {
      throw invalid(field, "Idioma desconocido");
    }
  }
  if (
    body.avatarPreset &&
    !(await db("avatar_presets").where({ key: body.avatarPreset }).first())
  ) {
    throw invalid("avatarPreset", "Avatar desconocido");
  }
  if (body.interestIds) {
    const found = await db("interests").whereIn("id", body.interestIds).count({ n: "*" }).first();
    if (found.n !== body.interestIds.length) {
      throw invalid("interestIds", "Interés desconocido");
    }
  }
}

function changesFrom(body, current) {
  const changes = {};
  const columns = {
    displayName: "display_name",
    nativeLanguage: "native_language",
    learningLanguage: "learning_language",
    bio: "bio",
    avatarPreset: "avatar_preset",
    timezone: "timezone",
    theme: "theme",
    uiLanguage: "ui_language",
  };
  for (const [field, column] of Object.entries(columns)) {
    if (body[field] !== undefined) {
      changes[column] = body[field] === "" ? null : body[field];
    }
  }
  const native = changes.native_language ?? current.native_language;
  const learning = changes.learning_language ?? current.learning_language;
  if (native && learning && native === learning) {
    throw invalid("learningLanguage", "El idioma que aprendés debe ser distinto del nativo");
  }
  // Cambiar los idiomas después del test vuelve a pedir el test.
  const languagesChanged =
    native !== current.native_language || learning !== current.learning_language;
  if (languagesChanged && current.placement_completed_at) {
    changes.level = null;
    changes.placement_completed_at = null;
  }
  return changes;
}

function isOnboardingComplete(row, interestCount) {
  return Boolean(
    row.native_language &&
      row.learning_language &&
      interestCount >= MIN_INTERESTS &&
      (row.avatar_preset || row.avatar_path) &&
      row.timezone,
  );
}

export function createProfileRouter() {
  const router = Router();

  router.get("/catalog", async (_req, res) => {
    const [languages, interests, avatars] = await Promise.all([
      db("languages").orderBy("code").select("code", "name_es", "name_en", "flag"),
      db("interests").orderBy("id").select("id", "key", "name_es", "name_en", "emoji"),
      db("avatar_presets").orderBy("sort_order").select("key", "label_es", "label_en"),
    ]);
    res.json({
      data: {
        languages: languages.map((l) => ({
          code: l.code,
          nameEs: l.name_es,
          nameEn: l.name_en,
          flag: l.flag,
        })),
        interests: interests.map((i) => ({
          id: i.id,
          key: i.key,
          nameEs: i.name_es,
          nameEn: i.name_en,
          emoji: i.emoji,
        })),
        avatars: avatars.map((a) => ({ key: a.key, labelEs: a.label_es, labelEn: a.label_en })),
      },
    });
  });

  router.patch("/me/profile", requireVerified, async (req, res) => {
    const body = validate(profileSchema, req.body);
    await checkCatalog(body);
    const userId = req.user.id;

    const result = await db.transaction(async (trx) => {
      const current = await trx("users").where({ id: userId }).forUpdate().first();
      const changes = changesFrom(body, current);
      if (body.interestIds) {
        await trx("user_interests").where({ user_id: userId }).delete();
        await trx("user_interests").insert(
          body.interestIds.map((interestId) => ({ user_id: userId, interest_id: interestId })),
        );
      }
      const interestIds = await trx("user_interests")
        .where({ user_id: userId })
        .orderBy("interest_id")
        .pluck("interest_id");
      const merged = { ...current, ...changes };
      if (!current.onboarding_completed_at && isOnboardingComplete(merged, interestIds.length)) {
        changes.onboarding_completed_at = trx.fn.now();
        // Como en Duolingo: la interfaz arranca en el idioma nativo (después se cambia en Perfil o
        // en la barra). Sólo si esta misma request no eligió otro.
        if (body.uiLanguage === undefined) {
          changes.ui_language = merged.native_language;
        }
      }
      const updated = await trx("users")
        .where({ id: userId })
        .update({ ...changes, updated_at: trx.fn.now() })
        .returning("*");
      return { user: updated[0], interestIds };
    });

    res.json({ data: { user: serializeUser(result.user, result.interestIds) } });
  });

  router.post("/me/avatar", requireVerified, avatarUpload, async (req, res) => {
    if (!req.file) {
      throw invalid("avatar", "Falta el archivo");
    }
    const mime = sniffImage(req.file.buffer);
    if (!mime) {
      throw new AppError(415, "UNSUPPORTED_MEDIA", "La foto debe ser JPEG, PNG o WebP");
    }
    const relative = await saveUpload("avatars", req.file.buffer, EXTENSIONS[mime]);
    const previous = req.user.avatar_path;
    const updated = await db("users")
      .where({ id: req.user.id })
      .update({ avatar_path: relative, updated_at: db.fn.now() })
      .returning("*");
    await deleteUpload(previous);
    const interestIds = await db("user_interests")
      .where({ user_id: req.user.id })
      .orderBy("interest_id")
      .pluck("interest_id");
    res.json({ data: { user: serializeUser(updated[0], interestIds) } });
  });

  // Quitar la foto propia: vuelve a verse el personaje elegido (o uno al azar si no tenía ninguno).
  router.delete("/me/avatar", requireVerified, async (req, res) => {
    const changes = { avatar_path: null, updated_at: db.fn.now() };
    if (!req.user.avatar_preset) {
      const randomAvatar = await db("avatar_presets").orderByRaw("random()").first("key");
      changes.avatar_preset = randomAvatar?.key ?? null;
    }
    const updated = await db("users").where({ id: req.user.id }).update(changes).returning("*");
    await deleteUpload(req.user.avatar_path);
    const interestIds = await db("user_interests")
      .where({ user_id: req.user.id })
      .orderBy("interest_id")
      .pluck("interest_id");
    res.json({ data: { user: serializeUser(updated[0], interestIds) } });
  });

  // Borrar la cuenta: nunca DELETE FROM users. Se anonimiza y se marca 'deleted' para que los
  // mensajes que mandó sigan teniendo autor en el historial del compañero.
  router.delete("/me", requireAuth, async (req, res) => {
    const { password } = validate(deleteAccountSchema, req.body);
    if (!(await bcrypt.compare(password, req.user.password_hash))) {
      throw new AppError(401, "INVALID_CREDENTIALS", "La contraseña no es correcta");
    }
    const userId = req.user.id;
    const unusableHash = await bcrypt.hash(randomBytes(32).toString("hex"), config.bcryptCost);
    await db.transaction(async (trx) => {
      await trx("users")
        .where({ id: userId })
        .update({
          email: `deleted-${userId}@deleted.invalid`,
          display_name: "Usuario eliminado",
          bio: null,
          avatar_preset: null,
          avatar_path: null,
          intro_audio_path: null,
          intro_audio_mime: null,
          intro_audio_duration_ms: null,
          password_hash: unusableHash,
          status: "deleted",
          deleted_at: trx.fn.now(),
          updated_at: trx.fn.now(),
        });
      await trx.raw(`delete from "session" where sess->>'userId' = ?`, [String(userId)]);
    });
    await deleteUpload(req.user.avatar_path);
    await deleteUpload(req.user.intro_audio_path);
    // io.js lo pasa a offline para sus amigos y corta sus sockets abiertos.
    events.emit(EVENTS.USER_STATUS_CHANGED, { userId, status: "deleted" });
    await new Promise((resolve, reject) => {
      req.session.destroy((error) => (error ? reject(error) : resolve()));
    });
    res.clearCookie("tandle.sid");
    res.status(204).end();
  });

  router.get("/users/:id/avatar", requireAuth, async (req, res) => {
    const { id } = validate(userIdSchema, req.params);
    const user = await db("users").where({ id }).whereNot({ status: "deleted" }).first();
    if (!user?.avatar_path) {
      throw new AppError(404, "NOT_FOUND", "Foto no encontrada");
    }
    const ext = path.extname(user.avatar_path).slice(1);
    res.type(MIME_BY_EXT[ext] ?? "application/octet-stream");
    res.set("Cache-Control", "private, max-age=300");
    res.sendFile(absoluteUploadPath(user.avatar_path));
  });

  registerIntroAudioRoutes(router);

  return router;
}
