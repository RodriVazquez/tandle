import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { config } from "../config.js";
import { deleteUpload } from "../lib/uploads.js";

// Borrar una cuenta: nunca DELETE FROM users. Se anonimiza y se marca 'deleted' para que los
// mensajes que mandó sigan teniendo autor en el historial del compañero; sus consultas de Contacto
// pierden nombre y email. Corre dentro de `trx` y borra sus sesiones guardadas, así sus cookies
// dejan de valer. Lo usan el propio usuario (Perfil) y el admin (panel).
export async function anonymizeAccount(trx, userId) {
  const unusableHash = await bcrypt.hash(randomBytes(32).toString("hex"), config.bcryptCost);
  const updated = await trx("users")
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
    })
    .returning("*");
  await trx.raw(`delete from "session" where sess->>'userId' = ?`, [String(userId)]);
  // Sus consultas de Contacto quedan para el historial del equipo, sin su nombre ni su email.
  await trx("contacts")
    .where({ user_id: userId })
    .update({
      name: "Usuario eliminado",
      email: `deleted-${userId}@deleted.invalid`,
    });
  return updated[0];
}

// Archivos subidos de la cuenta (foto y audio). Se borran después de confirmar la transacción.
export async function deleteAccountFiles(user) {
  await deleteUpload(user.avatar_path);
  await deleteUpload(user.intro_audio_path);
}
