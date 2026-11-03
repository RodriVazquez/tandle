import { Link } from "react-router";
import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import SiteFooter from "../../components/SiteFooter.jsx";
import SiteHeader from "../../components/SiteHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import useScrollIn from "../landing/useScrollIn.js";
import AboutTeam from "./AboutTeam.jsx";

export const route = { path: "/sobre-nosotros", layout: "bare", guard: "public" };

// "Sobre nosotros", con el estilo de la landing: títulos grandes con una palabra destacada y bloques
// que aparecen al hacer scroll (useScrollIn). Arriba, el origen del proyecto y el equipo; después,
// la misión y un cierre que lleva a Contacto.
export default function AboutPage() {
  const { t } = useI18n();
  const root = useScrollIn();
  return (
    <div ref={root} className="min-h-dvh overflow-x-clip bg-bg text-lg text-text">
      <SiteHeader />
      <main>
        <section className="mx-auto flex max-w-330 flex-col items-center gap-14 px-5 pt-10 pb-20 sm:px-8 lg:flex-row lg:pt-16 lg:pb-28">
          <div className="flex min-w-0 flex-col gap-6 tm-scroll-in lg:flex-1">
            <h1 className="font-display text-showcase font-black">
              {t("about.hero.titleBefore")}
              <span className="text-hl-moss">{t("about.hero.titleHighlight")}</span>
              {t("about.hero.titleAfter")}
            </h1>
            <p className="max-w-135 text-2xl leading-snug text-text-muted">
              {t("about.hero.text")}
            </p>
            {/* Globito como el de la portada de la landing, apenas inclinado y flotando muy suave. */}
            <p className="mt-2 max-w-105 self-start rounded-3xl rounded-bl-md bg-raised px-4.5 py-3 font-display text-xl leading-tight font-extrabold text-balance shadow-card -rotate-3 tm-float-soft-a">
              {t("about.hero.bubble")}
            </p>
          </div>
          <AboutTeam />
        </section>

        {/* La misión en una tarjeta pastel grande, como las de Practicar: Rue y Fenn se asoman desde
            adentro, abajo a la derecha, recortados por el borde de la tarjeta. data-theme="light":
            se ve igual en modo oscuro, como las demás tarjetas pastel. */}
        <section aria-labelledby="about-mission" className="mx-auto max-w-330 px-5 py-12 sm:px-8 lg:py-16">
          <div
            data-theme="light"
            className="tm-card flex min-h-110 flex-col items-start gap-6 bg-mustard px-7 pt-9 pb-52 tm-scroll-in sm:px-10 md:pb-44 lg:min-h-120 lg:px-16 lg:py-16 lg:pr-[38%]"
          >
            <h2 id="about-mission" className="tm-chip relative z-10 border-ink">
              {t("about.mission.title")}
            </h2>
            <p className="relative z-10 font-display text-mid font-black text-balance sm:text-hero lg:text-[clamp(52px,4.4vw,72px)]">
              {t("about.mission.textBefore")}
              <span className="text-hl-plum">{t("about.mission.textHighlight")}</span>
              {t("about.mission.textAfter")}
            </p>
            <PokeImage
              src={CHARACTERS.fenn}
              className="absolute right-44 -bottom-10 h-auto w-32 rotate-8 tm-float-soft-b lg:right-[25%] lg:-bottom-14 lg:w-48"
            />
            <PokeImage
              src={CHARACTERS.rue}
              className="absolute -right-6 -bottom-16 h-auto w-48 -rotate-6 tm-float-soft-a lg:right-[3%] lg:-bottom-24 lg:w-80"
            />
          </div>
        </section>

        <section className="mx-auto flex max-w-330 flex-col items-center gap-5 px-5 pt-8 pb-24 text-center tm-scroll-in sm:flex-row sm:justify-center sm:gap-8 sm:px-8 sm:text-left">
          <h2 className="tm-title">{t("about.cta.text")}</h2>
          <Link to="/contacto" className="tm-btn min-h-12 bg-mustard px-6 text-base text-ink">
            {t("about.cta.button")}
          </Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
