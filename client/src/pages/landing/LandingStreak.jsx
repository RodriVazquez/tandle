import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";
import Lines from "./Lines.jsx";

const WEEK = ["l", "m", "x", "j", "v", "s", "d"];
const STREAK_DAYS = 6;

// "Tu racha, día a día": la racha de 6 días y un logro.
export default function LandingStreak() {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-330 flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row">
      <div className="relative h-112.5 w-full max-w-150 min-w-0 tm-fit tm-scroll-in lg:flex-1">
        <div className="absolute top-7.5 left-30 flex h-60 w-[min(320px,80%)] rotate-5 flex-col items-center justify-center gap-3.5 rounded-card bg-raised shadow-card sm:left-67.5">
          <p className="flex items-baseline gap-3">
            <span className="font-display text-[110px] leading-[0.85] font-black tracking-[-0.05em] text-orange">
              {STREAK_DAYS}
            </span>
            <span className="font-display text-name font-black">{t("landing.streak.days")}</span>
          </p>
          <div className="flex gap-2.5" role="img" aria-label={t("landing.streak.week")}>
            {WEEK.map((day, i) => (
              <span
                key={day}
                className={`h-6.5 w-6.5 rounded-full ${i < STREAK_DAYS ? "bg-mustard" : "bg-border"}`}
              />
            ))}
          </div>
        </div>
        <div className="absolute top-67.5 left-5 flex h-42.5 w-75 -rotate-4 items-center justify-center gap-4.5 rounded-card bg-lilac px-5 text-ink shadow-card sm:left-49">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
            className="h-10 w-10 tm-twinkle"
          >
            <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
          </svg>
          <p className="font-display text-name leading-[0.95] font-black">
            <Lines text={t("landing.streak.achievement")} />
          </p>
        </div>
        <img
          src={CHARACTERS.eden}
          alt=""
          className="absolute top-2.5 left-0 h-auto w-47.5 -rotate-10 sm:w-60"
        />
      </div>
      <div className="flex min-w-0 flex-col gap-5 tm-scroll-in lg:flex-1">
        <h2 className="font-display text-showcase font-black">
          {t("landing.streak.titleBefore")}
          <span className="text-orange">{t("landing.streak.titleHighlight")}</span>
          {t("landing.streak.titleAfter")}
        </h2>
        <p className="max-w-135 text-2xl leading-snug text-text-muted">
          {t("landing.streak.text")}
        </p>
      </div>
    </section>
  );
}
