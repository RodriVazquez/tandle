import { videoConfig } from "./config.js";

const CLOUDFLARE_TURN_URL = "https://rtc.live.cloudflare.com/v1/turn/keys";

// Servidores ICE para la videollamada: credenciales TURN de Cloudflare cuando están configuradas,
// STUN público si no. El token sólo viaja del servidor a Cloudflare: nunca llega al navegador ni a
// los logs. En los tests se inyecta `fetchImpl`: ninguno llama a Cloudflare.
export function createIceProvider({
  fetchImpl = (...args) => globalThis.fetch(...args),
  keyId = videoConfig.turnKeyId,
  apiToken = videoConfig.turnApiToken,
  now = () => Date.now(),
} = {}) {
  let cached = null;
  let cachedAt = 0;

  function fallback(detail) {
    console.warn(JSON.stringify({ level: "warn", msg: "turn_credentials_unavailable", ...detail }));
    return videoConfig.stunOnly;
  }

  async function getIceServers() {
    if (!keyId || !apiToken) {
      return videoConfig.stunOnly;
    }
    if (cached && now() < cachedAt + videoConfig.iceCacheMs) {
      return cached;
    }
    let res;
    try {
      res = await fetchImpl(`${CLOUDFLARE_TURN_URL}/${keyId}/credentials/generate-ice-servers`, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ttl: videoConfig.turnCredentialTtlSec }),
      });
    } catch {
      return fallback({ status: "network_error" });
    }
    if (!res.ok) {
      return fallback({ status: res.status });
    }
    const body = await res.json().catch(() => null);
    if (!Array.isArray(body?.iceServers)) {
      return fallback({ status: res.status, reason: "missing_ice_servers" });
    }
    cached = body.iceServers;
    cachedAt = now();
    return cached;
  }

  return { getIceServers };
}
