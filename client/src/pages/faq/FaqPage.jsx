import { Link } from "react-router";
import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import SiteFooter from "../../components/SiteFooter.jsx";
import SiteHeader from "../../components/SiteHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import BackToTop from "../landing/BackToTop.jsx";
import useScrollIn from "../landing/useScrollIn.js";
import FaqItem from "./FaqItem.jsx";

export const route = { path: "/faq", layout: "bare", guard: "public" };

// Temas y preguntas, en orden. Los textos están en es.json / en.json bajo "faq.<tema>.<pregunta>".
const SECTIONS = [
  { key: "how", items: ["streak", "matching", "nonNative", "suggestions", "flashcards"] },
  { key: "account", items: ["safety", "access", "delete", "compromised"] },
  { key: "plus", items: ["what", "cancel"] },
];

// Preguntas frecuentes, con el estilo de la landing: título grande con una palabra destacada, un
// personaje con un globito y los temas en tarjetas con preguntas que se despliegan (como la ayuda de
// Duolingo). Al final, un atajo a Contacto.
export default function FaqPage() {
  const { t } = useI18n();
  const root = useScrollIn();
  return (
    <div ref={root} className="min-h-dvh overflow-x-clip bg-bg text-lg text-text">
      <SiteHeader />
      <main>
        {/* El relleno va en este div y no en <main>: así el botón de volver arriba (sticky al final de
            <main>) se frena justo encima del footer. */}
        <div className="mx-auto max-w-330 px-5 pt-8 pb-20 sm:px-8 lg:pt-12 lg:pb-28">
          <header className="relative flex flex-col gap-4 tm-scroll-in lg:min-h-56 lg:pr-[34%]">
            <h1 className="font-display text-hero font-black md:text-[clamp(52px,5.5vw,84px)]">
              {t("faq.titleBefore")}
              <span className="text-hl-blue">{t("faq.titleHighlight")}</span>
            </h1>
            <p className="max-w-135 text-xl leading-snug text-text-muted">{t("faq.subtitle")}</p>
            <div aria-hidden="true" className="absolute top-0 right-4 hidden w-60 lg:block">
              <PokeImage src={CHARACTERS.ode} className="h-auto w-full rotate-8 tm-float-soft-a" />
              <span className="absolute -top-4 -left-10 rounded-3xl rounded-br-md bg-raised px-5 py-2.5 font-display text-2xl font-extrabold shadow-card -rotate-6 tm-float-soft-b">
                ¿?
              </span>
            </div>
          </header>

          <div className="mt-10 flex flex-col gap-10 lg:mt-6 lg:gap-12">
            {SECTIONS.map(({ key, items }) => (
              <section key={key} aria-labelledby={`faq-${key}`} className="tm-scroll-in">
                <h2 id={`faq-${key}`} className="mb-4 tm-section">
                  {t(`faq.${key}.title`)}
                </h2>
                <ul className="rounded-card bg-raised px-6 shadow-card sm:px-8">
                  {items.map((item) => (
                    <FaqItem
                      key={item}
                      id={`${key}-${item}`}
                      question={t(`faq.${key}.${item}.q`)}
                      answer={t(`faq.${key}.${item}.a`)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <section className="mt-16 flex flex-col items-center gap-5 text-center tm-scroll-in sm:flex-row sm:justify-center sm:gap-8 sm:text-left">
            <h2 className="tm-title">{t("faq.cta.text")}</h2>
            <Link to="/contacto" className="tm-btn min-h-12 bg-mustard px-6 text-base text-ink">
              {t("faq.cta.button")}
            </Link>
          </section>
        </div>
        <BackToTop />
      </main>
      <SiteFooter />
    </div>
  );
}
