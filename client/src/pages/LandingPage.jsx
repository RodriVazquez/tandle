import { Link } from "react-router";
import { CHARACTERS } from "../components/characters.js";
import Logo from "../components/Logo.jsx";
import { useI18n } from "../i18n/index.jsx";
import { systemGreeting } from "../lib/greeting.js";
import LandingCast from "./LandingCast.jsx";

export const route = { path: "/", layout: "bare", guard: "public" };

// Portada: logo, personajes, la burbuja "Hello" y las dos acciones. Todo entra en una pantalla.
// Celular: tres personajes asomando por los lados, arriba del texto.
// Tablet y escritorio (md): como el hero de la landing, el texto a la izquierda y los ocho
// personajes a la derecha; --cast es el lado del bloque de personajes.
export default function LandingPage() {
  const { t } = useI18n();
  const greeting = systemGreeting();
  return (
    <main className="relative mx-auto flex h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-bg px-6 pt-8.5 pb-9 text-text short:pb-6 md:max-w-330 md:px-8 md:pt-6 md:pb-6 md:[--cast:min(475px,39vw,calc(100dvh-190px))]">
      <p className="relative z-10 flex items-center gap-2.5 font-display tm-title">
        <Logo />
        {t("app.name")}
      </p>
      {/* Los personajes forman un solo bloque con medidas fijas (375 × 360, como en el diseño) y
          se apoyan sobre el título, con Ceri asomando un poco detrás. Si la pantalla es más baja, el
          bloque entero se achica en proporción hasta entrar justo: la distribución es la misma en
          todos los celulares y nunca hace falta scrollear. Si sobra alto, el espacio queda entre el
          logo y los personajes. */}
      <div className="relative -mx-6 flex min-h-0 flex-1 flex-col justify-end-safe [container-type:size] md:hidden">
        <div className="relative mx-auto aspect-[375/360] w-[min(375px,calc(100cqh*375/360))] [container-type:inline-size]">
          <img
            src={CHARACTERS.zeli}
            alt=""
            className="pointer-events-none absolute top-[-1.1%] left-[38.1%] w-[82.7%] rotate-8 tm-float-a"
          />
          <img
            src={CHARACTERS.auri}
            alt=""
            className="pointer-events-none absolute top-[32.2%] left-[-16.5%] w-[54.4%] -rotate-10 tm-float-b"
          />
          <img
            src={CHARACTERS.ceri}
            alt=""
            className="pointer-events-none absolute top-[64.4%] left-[69.1%] w-[42.1%] -rotate-4 tm-float-c"
          />
          <span
            aria-hidden="true"
            lang={greeting.lang}
            className="absolute top-[27.2%] left-[6.4%] -rotate-4 tm-float-hello rounded-[4.3cqw] rounded-bl-[1.1cqw] bg-terracotta px-[3.7cqw] py-[1.6cqw] font-display text-[4.8cqw] font-extrabold text-cream"
          >
            {greeting.text}
          </span>
        </div>
      </div>
      {/* En celular este contenedor no existe (contents): el texto queda debajo de los personajes. */}
      <div className="contents md:flex md:flex-1 md:items-center md:justify-center md:gap-x-[calc(max(48px,4vw)+0.14*var(--cast))] md:pb-[3dvh]">
        <div className="relative mt-auto flex flex-col gap-5.5 short:gap-4 md:mt-0 md:gap-[min(40px,4dvh)]">
          {/* El título corta siempre como en el iPhone 16 ("Habla con / quien lo habla."): así la
            primera línea queda a la izquierda de Ceri en cualquier pantalla. En celulares más angostos
            que el iPhone 16, la letra se achica apenas para que "quien lo habla." siga entrando en una línea. */}
          <h1 className="max-w-[6em] font-display text-display font-extrabold text-wrap max-[392px]:text-[calc((100vw-3rem)/5.95)] short:text-hero md:max-w-[4.2em] md:text-[min(9.5vw,19.5dvh,160px)] md:short:text-[min(9.5vw,19.5dvh,160px)] lg:text-[min(10.5vw,19.5dvh,160px)] lg:short:text-[min(10.5vw,19.5dvh,160px)]">
            {t("landing.title")}
          </h1>
          <p className="max-w-75 text-lg leading-snug text-text-muted md:max-w-105 md:text-xl">
            {t("landing.subtitle")}
          </p>
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:gap-6">
            <Link to="/registro" className="tm-btn min-h-15 bg-mustard text-lg text-ink md:px-8">
              {t("landing.register")}
            </Link>
            <Link
              to="/entrar"
              className="inline-flex min-h-11 items-center justify-center py-3 text-lg font-bold"
            >
              {t("landing.login")}
            </Link>
          </div>
        </div>
        <div className="hidden md:block">
          <LandingCast />
        </div>
      </div>
    </main>
  );
}
