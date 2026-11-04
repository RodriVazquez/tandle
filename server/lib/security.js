import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import helmet from "helmet";
import { config } from "../config.js";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const builtIndex = path.join(rootDir, "client", "dist", "index.html");

export const PERMISSIONS_POLICY = "camera=(self), microphone=(self), geolocation=()";

// Hash del script de tema (el primer <script> sin src del HTML construido). Se calcula al
// arrancar desde client/dist, así nunca se desincroniza con lo que se sirve.
export function themeScriptHash(indexPath = builtIndex) {
  if (!existsSync(indexPath)) {
    return null;
  }
  const html = readFileSync(indexPath, "utf8");
  const match = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (!match) {
    return null;
  }
  return `'sha256-${createHash("sha256").update(match[1], "utf8").digest("base64")}'`;
}

export function createSecurityMiddleware() {
  const hash = themeScriptHash();
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: hash ? ["'self'", hash] : ["'self'"],
        // Las tipografías (Figtree, Gabarito y Noto Sans) vienen de Google Fonts: styles.css importa la
        // hoja de fonts.googleapis.com y esa hoja baja los archivos de fonts.gstatic.com.
        styleSrc: ["'self'", "https://fonts.googleapis.com"],
        imgSrc: ["'self'", "data:", "blob:"],
        mediaSrc: ["'self'", "blob:"],
        // Cubre el WebSocket de Socket.IO del mismo origen; WebRTC no pasa por connect-src.
        connectSrc: ["'self'"],
        fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: config.isProduction ? [] : null,
      },
    },
    strictTransportSecurity: config.isProduction ? { maxAge: 15552000 } : false,
  });
}

// helmet 8.3.0 no envía Permissions-Policy: cámara y micrófono sólo para nuestro origen.
export function permissionsPolicy(_req, res, next) {
  res.set("Permissions-Policy", PERMISSIONS_POLICY);
  next();
}
