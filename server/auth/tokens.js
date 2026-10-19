import { createHash, randomBytes } from "node:crypto";
import { config } from "../config.js";
import { db } from "../db.js";

const TTL_SEC = {
  verify_email: config.tokens.verifyEmailTtlSec,
  reset_password: config.tokens.resetPasswordTtlSec,
};

function hashToken(raw) {
  return createHash("sha256").update(raw).digest("hex");
}

// Devuelve el token en claro; en la base sólo queda su sha256.
export async function createToken(userId, kind) {
  const raw = randomBytes(32).toString("base64url");
  await db("auth_tokens").insert({
    user_id: userId,
    kind,
    token_hash: hashToken(raw),
    expires_at: new Date(Date.now() + TTL_SEC[kind] * 1000),
  });
  return raw;
}

// Una sola sentencia: dos requests con el mismo token nunca lo consumen las dos.
export async function consumeToken(raw, kind) {
  const result = await db.raw(
    `update auth_tokens set used_at = now()
     where token_hash = ? and kind = ? and used_at is null and expires_at > now()
     returning user_id`,
    [hashToken(raw), kind],
  );
  return result.rows[0]?.user_id ?? null;
}
