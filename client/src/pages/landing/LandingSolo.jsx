import { useI18n } from "../../i18n/index.jsx";
import { PERSONAJES } from "./landingAssets.js";

// "Sin compañero, sin problema": una tarjeta de repaso con la palabra y su traducción.
export default function LandingSolo() {
  const { t } = useI18n();
  return (
    <section className="relative mx-auto flex max-w-[1320px] flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row">
      <div className="lp-reveal order-1 flex min-w-0 lg:flex-1 flex-col gap-5">
        <h2 className="font-display text-[clamp(48px,6vw,92px)] font-black leading-[0.95] tracking-[-0.04em]">
          {t("landing.solo.titleBefore")}
          <span className="text-musgo">{t("landing.solo.titleHighlight")}</span>
          {t("landing.solo.titleAfter")}
        </h2>
        <p className="max-w-[540px] text-2xl leading-snug text-suave">{t("landing.solo.text")}</p>
      </div>
      <div className="lp-reveal lp-fit order-2 relative h-[415px] w-full min-w-0 max-w-[560px] lg:flex-1">
        <div className="absolute left-0 top-10 flex h-[190px] w-[300px] [transform:rotate(-6deg)] items-center justify-center rounded-[30px] bg-white shadow-landing-card">
          <span lang="en" className="font-display text-[44px] font-black tracking-[-0.03em]">
            heartbroken
          </span>
        </div>
        <div className="absolute left-[100px] top-[210px] flex h-[190px] w-[300px] [transform:rotate(5deg)] items-center justify-center rounded-[30px] bg-miel px-5 text-center shadow-landing-card sm:left-[130px]">
          <span
            lang="es"
            className="font-display text-[34px] font-black leading-none tracking-[-0.03em]"
          >
            con el corazón roto
          </span>
        </div>
        <img
          src={PERSONAJES.vex}
          alt="Vex"
          className="absolute right-0 top-0 h-auto w-[130px] [transform:rotate(18deg)] sm:-right-10 sm:w-[200px]"
        />
      </div>
    </section>
  );
}
