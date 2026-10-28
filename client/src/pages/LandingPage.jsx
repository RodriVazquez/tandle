import { Link } from "react-router";
import { CHARACTERS } from "../components/characters.js";
import Logo from "../components/Logo.jsx";
import { useI18n } from "../i18n/index.jsx";

export const route = { path: "/", layout: "bare", guard: "public" };

// Portada: logo, tres personajes asomando por los lados, la burbuja "Hello" y las dos acciones.
export default function LandingPage() {
  const { t } = useI18n();
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-bg px-6 pt-8.5 pb-9 text-text">
      <img
        src={CHARACTERS.zeli}
        alt=""
        className="pointer-events-none absolute top-17.5 -right-19.5 w-77.5 rotate-8 tm-float-a"
      />
      <img
        src={CHARACTERS.auri}
        alt=""
        className="pointer-events-none absolute top-47.5 -left-15.5 w-51 -rotate-10 tm-float-b"
      />
      <img
        src={CHARACTERS.ceri}
        alt=""
        className="pointer-events-none absolute top-76.5 -right-10.5 w-39.5 -rotate-4 tm-float-c"
      />
      <p className="relative flex items-center gap-2.5 font-display tm-title">
        <Logo />
        {t("app.name")}
      </p>
      <span
        aria-hidden="true"
        className="absolute top-43 left-6 -rotate-4 tm-float-hello rounded-2xl rounded-bl-sm bg-terracotta px-3.5 py-1.5 font-display text-lg font-extrabold text-cream"
      >
        {t("landing.hello")}
      </span>
      <div className="relative mt-auto flex flex-col gap-5.5 pt-90">
        <h1 className="font-display text-display font-extrabold text-wrap">{t("landing.title")}</h1>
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
