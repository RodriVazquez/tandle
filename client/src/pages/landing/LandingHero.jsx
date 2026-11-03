import { Link } from "react-router";
import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import { useI18n } from "../../i18n/index.jsx";
import Lines from "./Lines.jsx";

// Los ocho personajes del inicio: posición (porcentaje del bloque cuadrado), tamaño, giro propio y
// flotación. Rebotan al pasar el cursor, como en el resto de la app.
const CAST = [
  { key: "zeli", className: "top-[13%] left-[5%] w-[38%] -rotate-6 tm-float-a" },
  { key: "auri", className: "top-[-7%] left-[46%] w-[36%] rotate-5 tm-float-b" },
  { key: "ceri", className: "top-[54%] left-[33%] w-[44%] -rotate-3 tm-float-c" },
  { key: "fenn", className: "top-[71%] left-[78%] w-[22%] -rotate-8 tm-float-soft-a" },
  { key: "ode", className: "top-[10%] left-[83%] w-[22%] rotate-8 tm-float-ode" },
  { key: "rue", className: "top-[52%] left-[-14%] w-[42%] -rotate-6 tm-float-soft-b" },
  { key: "vex", className: "top-[36%] left-[50%] w-[22%] -rotate-12 tm-float-c" },
  { key: "eden", className: "top-[37%] left-[75.5%] w-[31%] rotate-8 tm-float-b" },
];

// El bloque de personajes mide --cast en tablet y escritorio: entra entero en la pantalla.
export default function LandingHero() {
  const { t } = useI18n();
  return (
    <section
      id="inicio"
      className="relative mx-auto max-w-330 px-5 pt-8 sm:px-8 md:grid md:min-h-[calc(100svh-92px)] md:grid-cols-[auto_auto] md:grid-rows-[auto_auto] md:content-center md:items-center md:justify-center md:gap-x-[calc(max(48px,4vw)+0.14*var(--cast))] md:pt-4 md:pb-[3svh] md:[--cast:min(475px,39vw,calc(100svh-162px))]"
    >
      <h1 className="relative z-10 font-display text-mega font-black md:col-start-1 md:row-start-1 md:self-end md:text-[min(10.5vw,19.5svh,160px)]">
        <Lines text={t("landing.hero.title")} />
      </h1>

      <div className="relative mx-auto mt-12 w-full max-w-130 md:col-start-2 md:row-span-2 md:row-start-1 md:mx-0 md:mt-[calc(0.07*var(--cast))] md:w-(--cast) md:max-w-none md:justify-self-start">
        <div className="relative aspect-square w-full">
          {CAST.map(({ key, className }) => (
            <PokeImage key={key} src={CHARACTERS[key]} className={`absolute h-auto ${className}`} />
          ))}
          <p className="absolute top-[-6%] left-0 rounded-3xl rounded-br-md bg-raised px-5.5 py-2.5 font-display text-[clamp(18px,2.4vw,28px)] font-extrabold whitespace-nowrap shadow-card tm-float-hello md:left-[-17%]">
            {t("landing.hero.bubble")}
          </p>
        </div>
      </div>

      <div className="relative z-10 mt-10 flex max-w-105 flex-col gap-5 md:col-start-1 md:row-start-2 md:mt-[min(40px,4svh)] md:gap-[min(20px,2.5svh)] md:self-start">
        <p className="text-xl text-text-muted">{t("landing.hero.subtitle")}</p>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-6">
          <Link to="/registro" className="tm-btn min-h-15 bg-mustard px-8 text-lg text-ink">
            {t("landing.cta")}
          </Link>
          <Link
            to="/entrar"
            className="inline-flex min-h-11 items-center justify-center py-3 text-lg font-bold sm:hidden"
          >
            {t("landing.login")}
          </Link>
        </div>
      </div>
    </section>
  );
}
