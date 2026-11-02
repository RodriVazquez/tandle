import { useI18n } from "../../i18n/index.jsx";
import { PERSONAJES } from "./landingAssets.js";

// "Nunca te quedas sin tema": una idea de conversación y la respuesta del otro.
export default function LandingTopics() {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-[1320px] flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row">
      <div className="lp-reveal order-1 flex min-w-0 lg:flex-1 flex-col gap-5">
        <h2 className="font-display text-[clamp(48px,6vw,92px)] font-black leading-[0.95] tracking-[-0.04em]">
          {t("landing.topics.titleBefore")}
          <span className="text-ciruela">{t("landing.topics.titleHighlight")}</span>
          {t("landing.topics.titleAfter")}
        </h2>
        <p className="max-w-[540px] text-2xl leading-snug text-suave">{t("landing.topics.text")}</p>
      </div>
      <div className="lp-reveal lp-fit order-2 relative h-[500px] w-full min-w-0 max-w-[560px] lg:flex-1">
        <div className="lp-float-idea-1 absolute left-2.5 top-10 w-[min(360px,90%)] [transform:rotate(-3deg)] rounded-[40px_40px_40px_8px] bg-lila px-[30px] py-[26px]">
          <div className="mb-2 text-xs font-extrabold uppercase tracking-[0.14em] text-suave">
            {t("landing.topics.label")}
          </div>
          <div className="font-display text-[30px] font-extrabold leading-[1.05] tracking-[-0.02em]">
            {t("landing.topics.question")}
          </div>
        </div>
        <div className="lp-float-idea-2 absolute left-0 top-[250px] max-w-[290px] [transform:rotate(2deg)] rounded-[30px_30px_8px_30px] bg-tinta px-[26px] py-4 text-[#FFF7EE]">
          <span className="font-display text-2xl font-extrabold">{t("landing.topics.answer")}</span>
        </div>
        <img
          src={PERSONAJES.auri}
          alt="Auri"
          className="absolute bottom-0 right-0 h-auto w-[220px] [transform:rotate(6deg)] sm:w-[280px]"
        />
      </div>
    </section>
  );
}
