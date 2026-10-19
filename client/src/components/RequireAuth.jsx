import { Navigate, useLocation } from "react-router";
import { useI18n } from "../i18n/index.jsx";
import { useMe } from "../lib/api.js";

const LEVELS = ["auth", "verified", "onboarded", "placed"];

function needs(guard, level) {
  const required = guard === "admin" ? "onboarded" : guard;
  return LEVELS.indexOf(required) >= LEVELS.indexOf(level);
}

function FullScreenSpinner() {
  const { t } = useI18n();
  return (
    <div
      role="status"
      aria-label={t("common.loading")}
      className="flex min-h-dvh items-center justify-center bg-bg"
    >
      <span
        aria-hidden="true"
        className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-primary"
      />
    </div>
  );
}

// Redirecciones cosméticas: la autorización real la decide el servidor en cada request.
export default function RequireAuth({ guard = "auth", children }) {
  const location = useLocation();
  const { data: user, isPending } = useMe();

  if (isPending) {
    return <FullScreenSpinner />;
  }
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/entrar?next=${next}`} replace />;
  }
  if (needs(guard, "verified") && !user.emailVerified) {
    return <Navigate to="/verifica-tu-email" replace />;
  }
  if (needs(guard, "onboarded") && !user.onboardingCompleted) {
    return <Navigate to="/bienvenida" replace />;
  }
  if (needs(guard, "placed") && !user.placementCompleted) {
    return <Navigate to="/nivel" replace />;
  }
  if (guard === "admin" && user.role !== "admin") {
    return <Navigate to="/descubrir" replace />;
  }
  return children;
}
