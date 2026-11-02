import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

// "Nunca te quedas sin tema": una idea de conversación y la respuesta del otro.
export default function LandingTopics() {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-330 flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row">
      <div className="order-1 flex min-w-0 flex-col gap-5 tm-scroll-in lg:flex-1">
        <h2 className="font-display text-showcase font-black">
          {t("landing.topics.titleBefore")}
          <span className="text-hl-plum">{t("landing.topics.titleHighlight")}</span>
          {t("landing.topics.titleAfter")}
        </h2>
        <p className="max-w-135 text-2xl leading-snug text-text-muted">
          {t("landing.topics.text")}
        </p>
      </div>
      <div className="relative order-2 h-125 w-full max-w-140 min-w-0 tm-fit tm-scroll-in lg:flex-1">
        <div className="absolute top-10 left-2.5 w-[min(360px,90%)] -rotate-3 rounded-[40px_40px_40px_8px] bg-lilac px-7.5 py-6.5 text-ink tm-float-soft-a">
          <p className="mb-2 text-xs font-extrabold tracking-[0.14em] text-ink/75 uppercase">
            {t("landing.topics.label")}
          </p>
          <p className="font-display text-title font-extrabold">{t("landing.topics.question")}</p>
        </div>
        <div className="absolute top-62.5 left-0 max-w-72.5 rotate-2 rounded-[30px_30px_8px_30px] bg-primary px-6.5 py-4 text-on-primary tm-float-soft-b">
          <p className="font-display text-2xl font-extrabold">{t("landing.topics.answer")}</p>
        </div>
        <img
          src={CHARACTERS.auri}
          alt=""
          className="absolute right-0 bottom-0 h-auto w-55 rotate-6 sm:w-70"
        />
      </div>
    </section>
  );
}
