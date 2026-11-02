import { useI18n } from "../../i18n/index.jsx";
import { PERSONAJES } from "./landingAssets.js";

const ICON = {
  width: 30,
  height: 30,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "#1C0C1D",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

const ICONS = {
  block: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M5.6 5.6l12.8 12.8" />
    </>
  ),
  report: <path d="M5 21V4M5 4h12l-2 4 2 4H5" />,
  unfriend: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
};

const ACTIONS = [
  ["block", "bg-lila", "text-[34px]"],
  ["report", "bg-miel", "text-[34px]"],
  ["unfriend", "bg-naranja", "text-[30px] leading-tight sm:text-[34px]"],
];

// "Seguridad primero": las tres acciones de seguridad.
export default function LandingSafety() {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-[1320px] flex-col items-center gap-12 px-5 pb-12 pt-12 sm:px-8 lg:flex-row lg:pt-20">
      <div className="lp-reveal order-1 flex min-w-0 lg:flex-1 flex-col gap-5">
        <h2 className="font-display text-[clamp(48px,6vw,92px)] font-black leading-[0.95] tracking-[-0.04em]">
          <span className="text-ciruela">{t("landing.safety.titleHighlight")}</span>
          {t("landing.safety.titleAfter")}
        </h2>
        <p className="max-w-[540px] text-2xl leading-snug text-suave">{t("landing.safety.text")}</p>
      </div>
      <div className="lp-reveal lp-fit order-2 relative h-[390px] w-full min-w-0 max-w-[560px] lg:flex-1">
        <div className="absolute left-2 top-10 flex w-[min(470px,94%)] [transform:rotate(-3deg)] flex-col gap-[30px] rounded-[30px] bg-white p-[38px] shadow-landing-card sm:left-[30px]">
          {ACTIONS.map(([key, tile, size]) => (
            <div key={key} className="flex items-center gap-4">
              <span
                className={`flex h-[58px] w-[58px] items-center justify-center rounded-[18px] ${tile}`}
              >
                <svg aria-hidden="true" {...ICON}>
                  {ICONS[key]}
                </svg>
              </span>
              <span className={`font-display font-extrabold tracking-[-0.02em] ${size}`}>
                {t(`landing.safety.${key}`)}
              </span>
            </div>
          ))}
        </div>
        <img
          src={PERSONAJES.ode}
          alt="Ode"
          className="absolute right-0 top-[-60px] h-auto w-[170px] [transform:rotate(26deg)] sm:-right-6 sm:w-[270px]"
        />
      </div>
    </section>
  );
}
