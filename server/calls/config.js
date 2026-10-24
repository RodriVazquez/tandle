import { z } from "zod";
import { config } from "../config.js";

// Configuración de videollamadas. server/config.js es literal del paso 1 y no se edita, así que
// este módulo es la única excepción a "sólo config.js lee process.env". Importar config.js ya cargó
// .env. Nunca loguea el token de Cloudflare.
const emptyToUndefined = (value) => (value === "" ? undefined : value);
const optionalText = z.preprocess(emptyToUndefined, z.string().optional());

const schema = z.object({
  CLOUDFLARE_TURN_KEY_ID: optionalText,
  CLOUDFLARE_TURN_API_TOKEN: optionalText,
  VIDEO_INVITE_TTL_SEC: z.coerce.number().int().positive().default(30),
});

const env = schema.parse(process.env);

if (config.isProduction) {
  const missing = ["CLOUDFLARE_TURN_KEY_ID", "CLOUDFLARE_TURN_API_TOKEN"].filter(
    (key) => !env[key],
  );
  if (missing.length > 0) {
    throw new Error(`Falta ${missing.join(" / ")} en producción`);
  }
}

export const videoConfig = {
  turnKeyId: env.CLOUDFLARE_TURN_KEY_ID,
  turnApiToken: env.CLOUDFLARE_TURN_API_TOKEN,
  turnCredentialTtlSec: 86400,
  iceCacheMs: 60 * 60 * 1000,
  stunOnly: [{ urls: "stun:stun.cloudflare.com:3478" }],
  inviteTtlSec: env.VIDEO_INVITE_TTL_SEC,
  proposalCooldownSec: 10,
};
