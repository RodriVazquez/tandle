import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import LandingFriends from "./LandingFriends.jsx";
import LandingGreetings from "./LandingGreetings.jsx";
import LandingHeader from "./LandingHeader.jsx";
import LandingHero from "./LandingHero.jsx";
import LandingSafety from "./LandingSafety.jsx";
import LandingSolo from "./LandingSolo.jsx";
import LandingSteps from "./LandingSteps.jsx";
import LandingStreak from "./LandingStreak.jsx";
import LandingTopics from "./LandingTopics.jsx";
import LandingVideo from "./LandingVideo.jsx";
import { PERSONAJES } from "./landingAssets.js";
import "./landing.css";

export const route = { path: "/", layout: "bare", guard: "public" };

// Aparición suave al hacer scroll: cada bloque `.lp-reveal` se muestra al entrar en pantalla.
function useReveal() {
  const root = useRef(null);
  useEffect(() => {
    const items = root.current?.querySelectorAll(".lp-reveal") ?? [];
    if (!("IntersectionObserver" in window)) {
      for (const el of items) el.classList.add("is-visible");
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15 },
    );
    for (const el of items) io.observe(el);
    return () => io.disconnect();
  }, []);
  return root;
}

// Landing pública de Tandle, migrada tal cual desde su diseño original (HTML + Tailwind). Siempre
// en claro: usa su propia paleta (crema, tinta, miel…), no los tokens de tema de la app.
export default function LandingPage() {
  const { t } = useI18n();
  const root = useReveal();
  return (
    <div
      ref={root}
      className="lp-root min-h-dvh overflow-x-hidden bg-crema font-sans text-lg leading-normal text-tinta"
    >
      <LandingHeader />
      <main>
        <LandingHero />
        <LandingGreetings />
        <LandingSteps />
        <div id="funciones">
          <LandingFriends />
          <LandingTopics />
          <LandingVideo />
          <LandingSolo />
          <LandingStreak />
          <LandingSafety />
        </div>

        <section
          id="unete"
          className="relative mx-auto max-w-[1320px] overflow-hidden px-5 pb-48 pt-20 sm:px-8 lg:pt-24 lg:h-[600px] lg:pb-0"
        >
          <h2 className="relative z-10 max-w-[860px] font-display text-[clamp(52px,8vw,128px)] font-black leading-[0.88] tracking-[-0.045em]">
            {t("landing.closing.title")}
          </h2>
          <Link
            to="/registro"
            className="relative z-10 mt-10 inline-block rounded-[10px] bg-miel px-10 py-[22px] text-xl font-extrabold transition hover:brightness-95"
          >
            {t("landing.cta")}
          </Link>
          <img
            src={PERSONAJES.rue}
            alt="Rue"
            className="absolute -bottom-24 right-4 h-auto w-[240px] [transform:rotate(8deg)] lg:-bottom-[150px] lg:right-[380px] lg:w-[340px]"
          />
        </section>
      </main>
    </div>
  );
}
