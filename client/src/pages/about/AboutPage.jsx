import { Link } from "react-router";
import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import SiteFooter from "../../components/SiteFooter.jsx";
import SiteHeader from "../../components/SiteHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import BackToTop from "../landing/BackToTop.jsx";
import useScrollIn from "../landing/useScrollIn.js";
import AboutJourney from "./AboutJourney.jsx";
import AboutMission from "./AboutMission.jsx";
import AboutPeople from "./AboutPeople.jsx";

export const route = { path: "/sobre-nosotros", layout: "bare", guard: "public" };

// "Sobre nosotros", con el estilo de la landing: títulos grandes con una palabra destacada y bloques
// que aparecen al hacer scroll (useScrollIn). Arriba, de dónde nace Tandle; después, las personas detrás del proyecto, el camino de la idea a la app, la misión y la
// visión, y un cierre con atajos a las preguntas frecuentes y a Contacto.
export default function AboutPage() {
  const { t } = useI18n();
  const root = useScrollIn();
  return (
    <div ref={root} className="min-h-dvh overflow-x-clip bg-bg text-lg text-text">
      <SiteHeader />
      <main>
        {/* Inicio: el texto a la izquierda, en capas (la idea en grande y el porqué más chico), y a
            la derecha dos personajes que se saludan, cada uno en su idioma, con la frase clave en un
            globito entre los dos: la "conexión" del título. */}
        <section className="mx-auto flex max-w-330 flex-col items-center gap-10 px-5 pt-8 pb-12 sm:px-8 lg:flex-row lg:gap-12 lg:pt-10 lg:pb-16">
          <div className="flex min-w-0 flex-col items-start gap-5 tm-scroll-in lg:flex-[1.15]">
            <p className="tm-chip border-text">{t("about.hero.eyebrow")}</p>
            <h1 className="font-display text-[clamp(44px,5vw,76px)] leading-[0.93] font-black tracking-[-0.045em] text-balance">
              {t("about.hero.titleBefore")}
              <span className="text-hl-moss">{t("about.hero.titleHighlight")}</span>
            </h1>
            <p className="max-w-150 text-[22px] leading-snug font-semibold">
              {t("about.hero.lead")}
            </p>
            <p className="max-w-140 text-lg leading-snug text-text-muted">{t("about.hero.text")}</p>
          </div>

          <div
            aria-hidden="true"
            className="relative h-110 w-full max-w-130 min-w-0 tm-fit tm-scroll-in lg:flex-1"
          >
            <span className="absolute top-6 left-4 rounded-3xl rounded-bl-md bg-mustard px-6 py-3 font-display text-4xl font-black text-ink shadow-card -rotate-6 tm-float-soft-a">
              ¡Hola!
            </span>
            <span className="absolute top-14 right-4 rounded-3xl rounded-br-md bg-sky px-6 py-3 font-display text-4xl font-black text-ink shadow-card rotate-5 tm-float-soft-b">
              Hello!
            </span>
            <p className="absolute top-34 left-1/2 w-[min(320px,78%)] -translate-x-1/2 rounded-3xl bg-raised px-5 py-4 text-center font-display text-xl leading-tight font-extrabold text-balance text-text shadow-card -rotate-2">
              {t("about.hero.bubble")}
            </p>
            <PokeImage
              src={CHARACTERS.ode}
              className="absolute bottom-0 left-0 h-auto w-44 -rotate-6 tm-float-soft-a sm:w-52"
            />
            {/* Vex espejado para que mire a Ode. El espejo va en un contenedor aparte: el rebote al
                pasar el cursor (poke) también usa `scale` y, si estuvieran en la misma imagen, lo
                desarmaría. La flotación va en el de afuera, así no se reinicia con el rebote. */}
            <div className="absolute -right-2 bottom-0 w-36 rotate-8 tm-float-soft-b sm:w-44">
              <div className="-scale-x-100">
                <PokeImage src={CHARACTERS.vex} className="block h-auto w-full [--tm-float:none]" />
              </div>
            </div>
          </div>
        </section>

        <AboutPeople />
        <AboutJourney />
        <AboutMission />

        {/* Cierre: la pregunta centrada y, debajo, los dos atajos (preguntas frecuentes y contacto). */}
        <section className="mx-auto flex max-w-330 flex-col items-center gap-6 px-5 pt-8 pb-24 text-center tm-scroll-in sm:px-8">
          <h2 className="tm-title">{t("about.cta.text")}</h2>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/faq" className="tm-btn min-h-12 bg-orange px-6 text-base text-ink">
              {t("about.cta.faq")}
            </Link>
            <Link to="/contacto" className="tm-btn min-h-12 bg-mustard px-6 text-base text-ink">
              {t("about.cta.button")}
            </Link>
          </div>
        </section>
        <BackToTop />
      </main>
      <SiteFooter />
    </div>
  );
}
