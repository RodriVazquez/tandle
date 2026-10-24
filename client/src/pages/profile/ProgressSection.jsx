import { useQuery } from "@tanstack/react-query";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

function Achievement({ achievement }) {
  const { t, lang } = useI18n();
  const locked = achievement.unlockedAt === null;
  const name = lang === "en" ? achievement.nameEn : achievement.nameEs;
  const description = lang === "en" ? achievement.descriptionEn : achievement.descriptionEs;
  return (
    <li
      data-testid={`achievement-${achievement.key}`}
      data-status={locked ? "locked" : "unlocked"}
      className={`flex items-center gap-3 rounded-input border border-border p-3 ${locked ? "text-text-muted" : ""}`}
    >
      <span aria-hidden="true" className={`text-2xl ${locked ? "opacity-40 grayscale" : ""}`}>
        {achievement.icon}
      </span>
      <div className="flex min-w-0 flex-col">
        <p className={locked ? "font-semibold" : "font-semibold text-text"}>{name}</p>
        <p className="text-sm">{description}</p>
      </div>
      {locked && (
        <span className="ml-auto shrink-0 rounded-full border border-border px-2 py-1 text-sm">
          {t("achievement.locked")}
        </span>
      )}
    </li>
  );
}

// Racha actual, mejor racha y los 8 logros (los bloqueados en gris, con su descripción).
export default function ProgressSection() {
  const { t } = useI18n();
  const progress = useQuery({
    queryKey: ["progress"],
    queryFn: () => api.get("/api/me/progress"),
  });

  return (
    <section className="flex flex-col gap-4 rounded-card bg-surface p-4 shadow-card">
      <h2 className="text-xl font-semibold">{t("progress.title")}</h2>
      {progress.isPending && (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="h-24 animate-pulse rounded-input bg-bg"
        />
      )}
      {progress.isError && (
        <div className="flex flex-col gap-3">
          <p className="text-danger">{t("common.error")}</p>
          <button
            type="button"
            onClick={() => progress.refetch()}
            className="min-h-11 rounded-full border border-border px-6 font-semibold"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {progress.data && (
        <>
          <dl className="grid grid-cols-2 gap-3">
            <div data-testid="current-streak" className="rounded-input bg-bg p-3">
              <dt className="text-sm text-text-muted">{t("progress.current")}</dt>
              <dd className="text-2xl font-bold">{progress.data.currentStreak}</dd>
            </div>
            <div data-testid="best-streak" className="rounded-input bg-bg p-3">
              <dt className="text-sm text-text-muted">{t("progress.best")}</dt>
              <dd className="text-2xl font-bold">{progress.data.bestStreak}</dd>
            </div>
          </dl>
          <h3 className="font-semibold">{t("progress.achievements")}</h3>
          <ul aria-label={t("progress.achievements")} className="flex flex-col gap-2">
            {progress.data.achievements.map((achievement) => (
              <Achievement key={achievement.key} achievement={achievement} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
