import { Link } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import Lines from "./Lines.jsx";
import { PERSONAJES } from "./landingAssets.js";

// Los ocho personajes del inicio: posición (porcentaje del bloque cuadrado), tamaño y giro propio.
const CAST = [
  ["zeli", "lp-float-1 left-[5%] top-[13%] w-[38%] [transform:rotate(-6deg)]"],
  ["auri", "lp-float-2 left-[46%] top-[-7%] w-[36%] [transform:rotate(5deg)]"],
  ["ceri", "lp-float-3 left-[33%] top-[54%] w-[44%] [transform:rotate(-3deg)]"],
  ["fenn", "lp-float-4 left-[78%] top-[71%] w-[22%] [transform:rotate(-8deg)]"],
  ["ode", "lp-float-5 left-[83%] top-[10%] w-[22%] [transform:rotate(8deg)]"],
  ["rue", "lp-float-6 left-[-14%] top-[52%] w-[42%] [transform:rotate(-6deg)]"],
  ["vex", "lp-float-7 left-[50%] top-[36%] w-[22%] [transform:rotate(-12deg)]"],
  ["eden", "lp-float-8 left-[75.5%] top-[37%] w-[31%] [transform:rotate(8deg)]"],
];

export default function LandingHero() {
  const { t } = useI18n();
  return (
    <section
      id="inicio"
      className="relative mx-auto max-w-[1320px] px-5 pt-6 sm:px-8 md:grid md:min-h-[calc(100svh-92px)] md:grid-cols-[auto_auto] md:justify-center md:grid-rows-[auto_auto] md:content-center md:items-center md:gap-x-[calc(max(48px,4vw)+0.14*min(475px,39vw,calc(100svh-162px)))] md:pt-0 md:pb-[3svh]"
    >
      <h1 className="relative z-10 font-display font-black leading-[0.86] tracking-[-0.05em] text-[clamp(64px,13vw,176px)] md:col-start-1 md:row-start-1 md:self-end md:text-[min(10.5vw,19.5svh,160px)]">
        <Lines text={t("landing.hero.title")} />
      </h1>

      {/* Personajes */}
      <div className="relative mx-auto mt-12 w-full max-w-[520px] md:col-start-2 md:row-span-2 md:row-start-1 md:mx-0 md:mt-[calc(0.07*min(475px,39vw,calc(100svh-162px)))] md:w-[min(475px,39vw,calc(100svh-162px))] md:max-w-none md:justify-self-start">
        <div className="relative aspect-square w-full" aria-hidden="false">
          {CAST.map(([key, className]) => (
            <img
              key={key}
              src={PERSONAJES[key]}
              alt={t(`landing.hero.alt.${key}`)}
              className={`absolute h-auto ${className}`}
            />
          ))}
          <div className="lp-float-bubble absolute left-[-17%] top-[-6%] whitespace-nowrap rounded-[26px_26px_6px_26px] bg-white px-[22px] py-2.5 font-display text-[clamp(18px,2.4vw,28px)] font-extrabold shadow-[0_10px_24px_rgba(28,12,29,.12)]">
            {t("landing.hero.bubble")}
          </div>
        </div>
      </div>

      {/* Bajada + botón */}
      <div className="relative z-10 mt-10 flex max-w-[420px] flex-col gap-5 md:col-start-1 md:row-start-2 md:self-start md:mt-[min(40px,4svh)] md:gap-[min(20px,2.5svh)]">
        <p className="text-xl text-suave">{t("landing.hero.subtitle")}</p>
        <div>
          <Link
            to="/registro"
            className="inline-block rounded-[10px] bg-miel px-[30px] py-[18px] text-lg font-extrabold transition hover:brightness-95"
          >
            {t("landing.cta")}
          </Link>
        </div>
      </div>
    </section>
  );
}
