import { useQuery } from "@tanstack/react-query";
import { useI18n } from "../i18n/index.jsx";
import { api } from "../lib/api.js";

// Llama de racha de la barra superior: el número es el de días seguidos con actividad.
export default function StreakBadge() {
  const { t } = useI18n();
  const progress = useQuery({
    queryKey: ["progress"],
    queryFn: () => api.get("/api/me/progress"),
  });
  const count = progress.data?.currentStreak ?? 0;
  return (
    <p
      data-testid="streak"
      className="inline-flex min-h-11 items-center gap-1 rounded-full bg-surface px-3 font-semibold shadow-card"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-5 w-5 text-accent"
        fill="currentColor"
      >
        <path d="M12 2c1 3.5-1.5 5-1.5 7.5 0 1.4 1 2.5 2.5 2.5s2.5-1.2 2.5-3c2 1.6 3.5 4 3.5 6.5A7 7 0 0 1 5 15.5C5 10.5 9.5 8 12 2Z" />
      </svg>
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">{t("progress.streakLabel", { count })}</span>
    </p>
  );
}
