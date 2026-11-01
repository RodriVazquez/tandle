import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import AchievementIcon from "./AchievementIcon.jsx";

const LOCK_PATHS = [
  "M7.5 11h9a2.5 2.5 0 0 1 2.5 2.5v4a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 17.5v-4A2.5 2.5 0 0 1 7.5 11Z",
  "M8 11V8a4 4 0 0 1 8 0v3",
];
const FLAME_PATH =
  "M12 2.5c.5 3.5 5.5 6 5.5 11.5a5.5 5.5 0 0 1-11 0c0-2.2 1-3.8 2.2-5 .3 1.5 1 2.3 2 2.6C9.8 8 10.8 4.5 12 2.5z";
const TROPHY_PATH =
  "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8.5 20h7";

function LineIcon({ paths, className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

function Achievement({ achievement, plain }) {
  const { t, lang } = useI18n();
  const locked = achievement.unlockedAt === null;
  const name = lang === "en" ? achievement.nameEn : achievement.nameEs;
  const description = lang === "en" ? achievement.descriptionEn : achievement.descriptionEs;
  // El meneo del ícono arranca al entrar el cursor y siempre termina; si el cursor vuelve a entrar
  // mientras se mueve, no se reinicia (así no se traba al pasar rápido por la lista).
  const [wiggling, setWiggling] = useState(false);
  return (
    <li
      onMouseEnter={() => setWiggling(true)}
      data-testid={`achievement-${achievement.key}`}
      data-status={locked ? "locked" : "unlocked"}
      className={`flex items-center gap-3.5 rounded-tile p-3.5 transition-transform duration-300 ease-smooth hover:scale-103 ${
        plain
          ? "min-h-0 gap-3 overflow-hidden border border-border bg-raised px-4 py-2.5 shadow-soft short:py-1.5 max-[1439px]:gap-2 max-[1439px]:px-3 min-[1440px]:px-5"
          : "bg-cream/55"
      }`}
    >
      <AchievementIcon
        achievementKey={achievement.key}
        locked={locked}
        wiggling={wiggling}
        onWiggleEnd={() => setWiggling(false)}
        compact={plain}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p
          className={`font-display leading-tight font-extrabold tracking-tight ${plain ? "text-sm min-[1440px]:text-base 2xl:text-lg" : "text-lg"}`}
        >
          {name}
        </p>
        <p
          className={`leading-snug text-text-muted ${plain ? "text-xs max-[1439px]:text-[11px] min-[1440px]:text-sm" : "text-sm"}`}
        >
          {description}
        </p>
      </div>
      {locked &&
        (plain ? (
          <span className="shrink-0 self-start pt-1 text-text-muted">
            <LineIcon paths={LOCK_PATHS} className="h-4.5 w-4.5" />
            <span className="sr-only">{t("achievement.locked")}</span>
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-text-muted px-2 py-1 text-xs font-bold text-text-muted">
            <LineIcon paths={LOCK_PATHS} className="h-3.5 w-3.5" />
            {t("achievement.locked")}
          </span>
        ))}
    </li>
  );
}

function Stat({ testId, label, value, iconPaths, plain }) {
  return (
    <div
      data-testid={testId}
      className={`flex flex-col gap-0.5 rounded-3xl px-4.5 py-4 ${
        plain ? "border border-border bg-raised px-5 py-5 shadow-soft short:py-3" : "bg-cream/55"
      }`}
    >
      <dt className="flex items-center gap-1.5 text-sm font-bold">
        <LineIcon paths={iconPaths} className={`h-4 w-4 ${plain ? "text-logo-orange" : ""}`} />
        {label}
      </dt>
      <dd
        className={`font-display text-hero leading-none font-black ${plain ? "short:text-mid" : ""}`}
      >
        {value}
      </dd>
    </div>
  );
}

// Datos de progreso (racha y logros). Comparte caché con la píldora de racha.
export function useProgress() {
  return useQuery({
    queryKey: ["progress"],
    queryFn: () => api.get("/api/me/progress"),
  });
}

function ProgressError({ progress }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-3 rounded-tile bg-surface p-5">
      <p className="font-semibold text-danger">{t("common.error")}</p>
      <button
        type="button"
        onClick={() => progress.refetch()}
        className="tm-btn border-2 border-outline"
      >
        {t("common.retry")}
      </button>
    </div>
  );
}

// Racha actual y mejor racha. `plain`: tarjetas sueltas con el fondo de la página (escritorio).
export function StreakStats({ progress, plain = false }) {
  const { t } = useI18n();
  if (!progress.data) {
    return null;
  }
  return (
    <dl className={`grid grid-cols-2 ${plain ? "gap-4" : "gap-3"}`}>
      <Stat
        testId="current-streak"
        label={t("progress.current")}
        value={progress.data.currentStreak}
        iconPaths={[FLAME_PATH]}
        plain={plain}
      />
      <Stat
        testId="best-streak"
        label={t("progress.best")}
        value={progress.data.bestStreak}
        iconPaths={[plain ? FLAME_PATH : TROPHY_PATH]}
        plain={plain}
      />
    </dl>
  );
}

// Los 8 logros (los bloqueados en gris). `plain`: grilla de 2 columnas de tarjetas sueltas.
export function AchievementList({ progress, plain = false }) {
  const { t } = useI18n();
  if (!progress.data) {
    return null;
  }
  return (
    <ul
      aria-label={t("progress.achievements")}
      className={
        plain
          ? "grid h-full grid-cols-2 grid-rows-4 gap-3 min-[1440px]:gap-4"
          : "flex flex-col gap-2.5"
      }
    >
      {progress.data.achievements.map((achievement) => (
        <Achievement key={achievement.key} achievement={achievement} plain={plain} />
      ))}
    </ul>
  );
}

export function achievementCounts(progress) {
  const unlocked = progress.data?.achievements.filter((a) => a.unlockedAt !== null).length ?? 0;
  const total = progress.data?.achievements.length ?? 0;
  return { unlocked, total };
}

// Celular y tablet: racha y logros juntos en la tarjeta naranja.
export default function ProgressSection() {
  const { t } = useI18n();
  const progress = useProgress();
  const { unlocked, total } = achievementCounts(progress);

  return (
    <section data-theme="light" className="tm-card flex flex-col gap-3.5 bg-orange p-5">
      <h2 className="tm-section">{t("progress.title")}</h2>
      {progress.isPending && (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="h-28 animate-pulse rounded-3xl bg-cream/55"
        />
      )}
      {progress.isError && <ProgressError progress={progress} />}
      {progress.data && (
        <>
          <StreakStats progress={progress} />
          <h3 className="mt-2 text-sm font-bold text-text-muted">
            {t("progress.achievementsCount", { count: unlocked, total })}
          </h3>
          <AchievementList progress={progress} />
        </>
      )}
    </section>
  );
}
