import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";
import { MockSuggestion } from "./MockCards.jsx";
import { MockBubble } from "./MockChat.jsx";

// "Nunca te quedas sin tema": la tarjeta "Sugerencias para la charla" de la sesión y, debajo, la
// respuesta del compañero en el chat. La idea le llega a quien habla en su idioma nativo.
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
        <MockSuggestion className="absolute top-16 left-2.5 w-[min(450px,96%)] -rotate-3 tm-float-soft-a" />
        <div className="absolute top-86 left-0 flex w-[min(330px,64%)] rotate-2 flex-col tm-float-soft-b">
          <MockBubble
            onSurface
            bubbleClass="shadow-card"
            translatable={false}
            text={t("landing.topics.answer")}
            lang={t("landing.mock.nativeCode")}
          />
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
