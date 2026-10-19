import { z } from "zod";

export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function validate(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError(
      422,
      "VALIDATION_ERROR",
      "Datos inválidos",
      z.flattenError(result.error).fieldErrors,
    );
  }
  return result.data;
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Defensa CSRF junto con SameSite=Lax: toda request mutante a /api exige el header del cliente.
export function requireClientHeader(req, _res, next) {
  if (SAFE_METHODS.has(req.method) || !req.path.startsWith("/api")) {
    next();
    return;
  }
  if (req.get("X-Tandem-Client") !== "1") {
    next(new AppError(403, "CSRF_HEADER_MISSING", "Falta el header X-Tandem-Client"));
    return;
  }
  next();
}
