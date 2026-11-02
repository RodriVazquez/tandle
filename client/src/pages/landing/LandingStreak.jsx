import { useI18n } from "../../i18n/index.jsx";
import Lines from "./Lines.jsx";
import { PERSONAJES } from "./landingAssets.js";

const WEEK = [true, true, true, true, true, true, false];

// "Tu racha, día a día": la racha de 6 días y un logro.
export default function LandingStreak() {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-[1320px] flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row">
      <div className="lp-reveal lp-fit relative h-[450px] w-full min-w-0 max-w-[600px] lg:flex-1">
        <div className="absolute left-[120px] top-[30px] flex h-[240px] w-[min(320px,80%)] [transform:rotate(5deg)] flex-col items-center justify-center gap-3.5 rounded-[30px] bg-white shadow-landing-card sm:left-[270px]">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-[110px] font-black leading-[0.85] tracking-[-0.05em] text-naranja">
              6
            </span>
            <span className="font-display text-[34px] font-black tracking-[-0.03em]">
              {t("landing.streak.days")}
            </span>
          </div>
          <div className="flex gap-2.5" role="img" aria-label={t("landing.streak.week")}>
            {WEEK.map((done, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: los días de la semana de muestra son fijos.
                key={i}
                className={`h-[26px] w-[26px] rounded-full ${done ? "bg-miel" : "bg-[#EDE0D0]"}`}
              />
            ))}
          </div>
        </div>
        <div className="absolute left-5 top-[270px] flex h-[170px] w-[300px] [transform:rotate(-4deg)] items-center justify-center gap-[18px] rounded-[30px] bg-lila px-5 shadow-landing-card sm:left-[196px]">
          <svg
            className="lp-star-twinkle"
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="#1C0C1D"
            stroke="#1C0C1D"
            strokeWidth="2.2"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
          </svg>
          <span className="font-display text-[34px] font-black leading-[0.95] tracking-[-0.03em]">
            <Lines text={t("landing.streak.achievement")} />
          </span>
        </div>
        <img
          src={PERSONAJES.eden}
          alt="Eden"
          className="absolute left-0 top-2.5 h-auto w-[190px] [transform:rotate(-10deg)] sm:w-[240px]"
        />
      </div>
      <div className="lp-reveal flex min-w-0 lg:flex-1 flex-col gap-5">
        <h2 className="font-display text-[clamp(48px,6vw,92px)] font-black leading-[0.95] tracking-[-0.04em]">
          {t("landing.streak.titleBefore")}
          <span className="text-naranja">{t("landing.streak.titleHighlight")}</span>
          {t("landing.streak.titleAfter")}
        </h2>
        <p className="max-w-[540px] text-2xl leading-snug text-suave">{t("landing.streak.text")}</p>
      </div>
    </section>
  );
}
