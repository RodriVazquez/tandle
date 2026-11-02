import { Link } from "react-router";
import Logo from "../../components/Logo.jsx";
import { useI18n } from "../../i18n/index.jsx";

// Los dos idiomas de la interfaz, cada uno escrito en su propio idioma.
const LANGS = [
  { code: "es", short: "ES", name: "Español" },
  { code: "en", short: "EN", name: "English" },
];

// Encabezado de la landing: logo, idioma de la interfaz (el mismo que usa toda la app), entrar y
// crear cuenta. En celular los dos links se esconden: están debajo del título, en el inicio.
export default function LandingHeader() {
  const { t, lang, setLang } = useI18n();
  return (
    <header className="relative z-50 mx-auto flex max-w-330 items-center justify-between gap-3 px-5 py-6 sm:px-8">
      <a href="#inicio" className="flex items-center gap-2.5 font-display tm-title">
        <Logo size="h-11 w-11" />
        {t("app.name")}
      </a>

      <nav aria-label={t("landing.nav")} className="flex items-center gap-2 sm:gap-4">
        <fieldset className="m-0 flex min-w-0 rounded-full border-0 bg-raised p-0.5 shadow-card">
          <legend className="sr-only">{t("landing.language")}</legend>
          {LANGS.map((option) => {
            const active = option.code === lang;
            return (
              <button
                key={option.code}
                type="button"
                lang={option.code}
                aria-label={option.name}
                aria-pressed={active}
                onClick={() => setLang(option.code)}
                className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-extrabold transition-colors duration-200 ease-out ${
                  active ? "bg-mustard text-ink" : "text-text-muted hover:text-text"
                }`}
              >
                {option.short}
              </button>
            );
          })}
        </fieldset>
        <Link to="/entrar" className="hidden min-h-11 items-center px-2 font-bold sm:inline-flex">
          {t("landing.login")}
        </Link>
        <Link
          to="/registro"
          className="tm-btn hidden min-h-11 bg-mustard px-4 text-base whitespace-nowrap text-ink sm:inline-flex"
        >
          {t("landing.cta")}
        </Link>
      </nav>
    </header>
  );
}
