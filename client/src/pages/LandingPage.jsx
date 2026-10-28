import { Link } from "react-router";
import { CHARACTERS } from "../components/characters.js";
import Logo from "../components/Logo.jsx";
import { useI18n } from "../i18n/index.jsx";

export const route = { path: "/", layout: "bare", guard: "public" };

// Portada: logo, tres personajes asomando por los lados, la burbuja "Hello" y las dos acciones.
// Todo entra en una pantalla: la zona de personajes toma el alto que sobra, así nunca hace falta scrollear.
export default function LandingPage() {
  const { t } = useI18n();
  return (
    <main className="relative mx-auto flex h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-bg px-6 pt-8.5 pb-9 text-text short:pb-6">
      <p className="relative z-10 flex items-center gap-2.5 font-display tm-title">
        <Logo />
        {t("app.name")}
      </p>
      {/* Los personajes forman un solo bloque con medidas fijas (375 × 360, como en el diseño):
          las distancias entre ellos no cambian con el ancho del dispositivo. Sólo si la pantalla es
          baja, el bloque entero se achica en proporción para que todo entre sin scroll. Ceri puede
          asomar hasta 60 px detrás del título, como en el diseño, así casi nunca hace falta achicarlo. */}
      <div className="relative -mx-6 min-h-0 flex-1 [container-type:size]">
        <div className="relative mx-auto aspect-[375/360] w-[min(375px,calc(100cqh*375/300))] [container-type:inline-size]">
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
            className="absolute top-[27.2%] left-[6.4%] -rotate-4 tm-float-hello rounded-[4.3cqw] rounded-bl-[1.1cqw] bg-terracotta px-[3.7cqw] py-[1.6cqw] font-display text-[4.8cqw] font-extrabold text-cream"
          >
            {t("landing.hello")}
          </span>
        </div>
      </div>
      <div className="relative mt-auto flex flex-col gap-5.5 short:gap-4">
        <h1 className="font-display text-display font-extrabold text-wrap short:text-hero">
          {t("landing.title")}
        </h1>
        <p className="max-w-75 text-lg leading-snug text-text-muted">{t("landing.subtitle")}</p>
        <div className="flex flex-col gap-2.5">
          <Link to="/registro" className="tm-btn min-h-15 bg-mustard text-lg text-ink">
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
    </main>
  );
}
