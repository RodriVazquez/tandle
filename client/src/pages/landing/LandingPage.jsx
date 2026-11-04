import { Link } from "react-router";
import { CHARACTERS } from "../../components/characters.js";
import SiteFooter from "../../components/SiteFooter.jsx";
import SiteHeader from "../../components/SiteHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import LandingFriends from "./LandingFriends.jsx";
import LandingGreetings from "./LandingGreetings.jsx";
import LandingHero from "./LandingHero.jsx";
import LandingSafety from "./LandingSafety.jsx";
import LandingSolo from "./LandingSolo.jsx";
import LandingSteps from "./LandingSteps.jsx";
import LandingStreak from "./LandingStreak.jsx";
import LandingTopics from "./LandingTopics.jsx";
import LandingVideo from "./LandingVideo.jsx";
import BackToTop from "./BackToTop.jsx";
import useScrollIn from "./useScrollIn.js";

export const route = { path: "/", layout: "bare", guard: "public" };

// Landing pública de Tandle. Usa los tokens, las utilidades (`tm-btn`, `tm-float-*`,
// `tm-scroll-in`…) y los personajes de la app, y sigue el tema claro u oscuro como el resto.
// Las secciones de abajo aparecen al hacer scroll (useScrollIn).
export default function LandingPage() {
  const { t } = useI18n();
  const root = useScrollIn();
  return (
    <div ref={root} className="min-h-dvh overflow-x-clip bg-bg text-lg text-text">
      <SiteHeader />
      <main>
        <LandingHero />
        <LandingGreetings />
        <LandingSteps />
        <LandingFriends />
        <LandingTopics />
        <LandingVideo />
        <LandingSolo />
        <LandingStreak />
        <LandingSafety />

        <section
          id="unete"
          className="relative mx-auto max-w-330 overflow-hidden px-5 pt-20 pb-48 sm:px-8 lg:h-150 lg:pt-24 lg:pb-0"
        >
          <h2 className="relative z-10 max-w-215 font-display text-closing font-black">
            {t("landing.closing.title")}
          </h2>
          <Link
            to="/registro"
            className="tm-btn relative z-10 mt-10 min-h-15 bg-mustard px-10 text-xl text-ink"
          >
            {t("landing.cta")}
          </Link>
          <img
            src={CHARACTERS.rue}
            alt=""
            className="absolute right-4 -bottom-24 h-auto w-60 rotate-8 lg:right-95 lg:-bottom-37.5 lg:w-85"
          />
        </section>
        <BackToTop />
      </main>
      <SiteFooter />
    </div>
  );
}
