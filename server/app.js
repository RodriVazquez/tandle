import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { createAdminRouter } from "./admin/routes.js";
import { loadUser } from "./auth/guards.js";
import { createAuthRouter } from "./auth/routes.js";
import { createSessionMiddleware } from "./auth/session.js";
import { createCallsRouter } from "./calls/routes.js";
import { config } from "./config.js";
import { db } from "./db.js";
import { createFlashcardsRouter } from "./flashcards/routes.js";
import { createFriendsRouter } from "./friends/routes.js";
import { requireClientHeader } from "./lib/http.js";
import { createMatchingRouter } from "./matching/routes.js";
import { createPlacementRouter } from "./placement/routes.js";
import { createProfileRouter } from "./profile/routes.js";
import { createSafetyRouter } from "./safety/routes.js";
import { createSessionsRouter } from "./sessions/routes.js";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(rootDir, "client", "dist");

const STATUS_CODES = {
  400: "BAD_REQUEST",
  401: "UNAUTHENTICATED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  413: "PAYLOAD_TOO_LARGE",
  415: "UNSUPPORTED_MEDIA",
  422: "VALIDATION_ERROR",
  429: "RATE_LIMITED",
};

function notFound(_req, _res, next) {
  const error = new Error("Ruta no encontrada");
  error.status = 404;
  error.code = "NOT_FOUND";
  next(error);
}

function errorHandler(err, _req, res, _next) {
  const status = Number.isInteger(err.status) ? err.status : 500;
  const hasCode = typeof err.code === "string" && /^[A-Z_]+$/.test(err.code);
  const code = hasCode && status !== 500 ? err.code : (STATUS_CODES[status] ?? "INTERNAL");
  const message = status === 500 ? "Error interno del servidor" : err.message;
  if (status === 500) {
    console.error(err);
  }
  const body = { error: { code, message } };
  if (err.details) {
    body.error.details = err.details;
  }
  res.status(status).json(body);
}

export function createApp(deps = {}) {
  const app = express();
  app.locals.deps = deps;
  app.disable("x-powered-by");
  if (config.isProduction) {
    app.set("trust proxy", 1);
  }
  app.use(express.json({ limit: "100kb" }));

  const sessionMiddleware = createSessionMiddleware();
  app.locals.sessionMiddleware = sessionMiddleware;
  app.use(sessionMiddleware);
  app.use(requireClientHeader);
  app.use(loadUser);

  app.get("/api/health", async (_req, res) => {
    try {
      await db.raw("select 1");
      res.json({ data: { ok: true, db: "up" } });
    } catch {
      res.status(503).json({ error: { code: "DB_UNAVAILABLE", message: "La base no responde" } });
    }
  });

  // Routers de la API: se montan aquí, antes del 404 JSON de /api.
  app.use("/api/auth", createAuthRouter(deps));
  app.use("/api", createProfileRouter());
  app.use("/api", createPlacementRouter());
  app.use("/api", createMatchingRouter());
  app.use("/api", createFriendsRouter());
  app.use("/api", createSessionsRouter());
  app.use("/api", createCallsRouter(deps));
  app.use("/api", createSafetyRouter());
  app.use("/api", createFlashcardsRouter());
  app.use("/api/admin", createAdminRouter());

  app.use("/api", notFound);

  if (existsSync(distDir)) {
    app.use(express.static(distDir, { index: false }));
    app.get("/{*splat}", (_req, res) => {
      res.set("Cache-Control", "no-cache");
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.use(errorHandler);
  return app;
}
