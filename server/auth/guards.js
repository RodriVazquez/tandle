import { config } from "../config.js";
import { db } from "../db.js";
import { AppError } from "../lib/http.js";

const BLOCKED_STATUSES = new Set(["suspended", "deleted"]);

function destroySession(req) {
  return new Promise((resolve) => {
    req.session.destroy(() => resolve());
  });
}

// Carga req.user desde la sesión. Cuentas suspendidas o borradas pierden la sesión.
export async function loadUser(req, _res, next) {
  req.user = null;
  const userId = req.session?.userId;
  if (!userId) {
    next();
    return;
  }
  const user = await db("users").where({ id: userId }).first();
  if (!user || BLOCKED_STATUSES.has(user.status)) {
    await destroySession(req);
    next();
    return;
  }
  const lastActive = new Date(user.last_active_at).getTime();
  if (Date.now() - lastActive > config.lastActiveThrottleMs) {
    await db("users").where({ id: user.id }).update({ last_active_at: db.fn.now() });
  }
  req.user = user;
  next();
}

export function requireAuth(req, _res, next) {
  if (!req.user) {
    next(new AppError(401, "UNAUTHENTICATED", "Iniciá sesión para continuar"));
    return;
  }
  next();
}

export function requireVerified(req, res, next) {
  requireAuth(req, res, (error) => {
    if (error) {
      next(error);
      return;
    }
    if (!req.user.email_verified_at) {
      next(new AppError(403, "EMAIL_NOT_VERIFIED", "Verificá tu email para continuar"));
      return;
    }
    next();
  });
}

export function requireOnboarded(req, res, next) {
  requireVerified(req, res, (error) => {
    if (error) {
      next(error);
      return;
    }
    if (!req.user.onboarding_completed_at) {
      next(new AppError(403, "ONBOARDING_REQUIRED", "Completá tu perfil para continuar"));
      return;
    }
    next();
  });
}

export function requirePlaced(req, res, next) {
  requireOnboarded(req, res, (error) => {
    if (error) {
      next(error);
      return;
    }
    if (!req.user.placement_completed_at) {
      next(new AppError(403, "PLACEMENT_REQUIRED", "Hacé el test de nivel para continuar"));
      return;
    }
    next();
  });
}

export function requireAdmin(req, res, next) {
  requireAuth(req, res, (error) => {
    if (error) {
      next(error);
      return;
    }
    if (req.user.role !== "admin") {
      next(new AppError(403, "FORBIDDEN", "No tenés permiso para esto"));
      return;
    }
    next();
  });
}

export function serializeUser(row, interestIds = []) {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    emailVerified: row.email_verified_at !== null,
    role: row.role,
    plan: row.plan,
    status: row.status,
    onboardingCompleted: row.onboarding_completed_at !== null,
    placementCompleted: row.placement_completed_at !== null,
    nativeLanguage: row.native_language,
    learningLanguage: row.learning_language,
    level: row.level,
    theme: row.theme,
    uiLanguage: row.ui_language,
    timezone: row.timezone,
    avatarPreset: row.avatar_preset,
    hasPhoto: row.avatar_path !== null,
    introAudioMs: row.intro_audio_duration_ms ?? null,
    bio: row.bio,
    interestIds,
  };
}

// Datos visibles para otra persona: sin email ni datos de cuenta.
export function serializePublicUser(row) {
  return {
    id: row.id,
    displayName: row.display_name,
    nativeLanguage: row.native_language,
    learningLanguage: row.learning_language,
    level: row.level,
    avatarPreset: row.avatar_preset,
    hasPhoto: row.avatar_path !== null,
    introAudioMs: row.intro_audio_duration_ms ?? null,
    bio: row.bio,
  };
}
