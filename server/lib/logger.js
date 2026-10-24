import { randomUUID } from "node:crypto";
import { config } from "../config.js";

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const REDACTED_KEYS = new Set(["password", "token", "sessionsecret", "cookie", "authorization"]);
const REQUEST_ID = /^[A-Za-z0-9-]{8,64}$/;

// Copia los campos reemplazando secretos por "[redactado]", también en objetos anidados.
function redact(value, depth = 0) {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (Array.isArray(value)) {
    return depth > 5 ? "[…]" : value.map((item) => redact(item, depth + 1));
  }
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (depth > 5) {
    return "[…]";
  }
  const out = {};
  for (const [key, inner] of Object.entries(value)) {
    out[key] = REDACTED_KEYS.has(key.toLowerCase()) ? "[redactado]" : redact(inner, depth + 1);
  }
  return out;
}

// Una línea JSON por evento: { time, level, msg, ...campos }.
export function createLogger({ write = (line) => process.stdout.write(line) } = {}) {
  const threshold = LEVELS[config.logLevel] ?? LEVELS.info;
  const log =
    (level) =>
    (msg, fields = {}) => {
      if (LEVELS[level] < threshold) {
        return;
      }
      const entry = { time: new Date().toISOString(), level, msg, ...redact(fields) };
      write(`${JSON.stringify(entry)}\n`);
    };
  return { debug: log("debug"), info: log("info"), warn: log("warn"), error: log("error") };
}

// Request id (entrante si es válido, si no uno nuevo) y una línea de log al terminar.
export function requestContext(logger) {
  return (req, res, next) => {
    const incoming = req.get("X-Request-Id");
    req.id = incoming && REQUEST_ID.test(incoming) ? incoming : randomUUID();
    res.set("X-Request-Id", req.id);
    const started = process.hrtime.bigint();
    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
      logger.info("request", {
        requestId: req.id,
        method: req.method,
        path: req.originalUrl.split("?")[0],
        status: res.statusCode,
        durationMs: Math.round(durationMs * 10) / 10,
      });
    });
    next();
  };
}

export const logger = createLogger();
