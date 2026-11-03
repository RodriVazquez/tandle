import { Link } from "react-router";
import { useI18n } from "../i18n/index.jsx";
import Logo from "./Logo.jsx";
import ThemeToggle from "./topbar/ThemeToggle.jsx";
import UiLanguageSelect from "./topbar/UiLanguageSelect.jsx";

// Barra de las páginas públicas (Sobre nosotros, Planes, FAQ y Contacto), igual a la de entrar y
// registrarse (AuthLayout): logo, el idioma y el modo claro/oscuro (guardados sólo en el navegador)
// y, a la derecha, entrar y crear cuenta, como en la landing. En celular esos dos bajan a una
// segunda fila. Con `sticky` queda fija arriba al hacer scroll (en la landing).
export default function SiteHeader({ sticky = false }) {
  const { t } = useI18n();
  return (
    <header className={`border-b border-border bg-raised ${sticky ? "sticky top-0 z-50" : ""}`}>
      <div className="mx-auto flex w-full max-w-350 flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 sm:h-18 sm:flex-nowrap sm:py-0 md:px-8">
        <Link to="/" aria-label={t("siteNav.home")} className="mr-auto flex shrink-0 items-center gap-2.5">
          <Logo size="h-10 w-10" />
          <span aria-hidden="true" className="font-display text-2xl font-extrabold tracking-tight">
            {t("app.name")}
          </span>
        </Link>
        <div className="flex items-center gap-2.5">
          <UiLanguageSelect local />
          <ThemeToggle local />
        </div>
        <nav
          aria-label={t("landing.nav")}
          className="order-last flex w-full items-center gap-2 sm:order-none sm:w-auto sm:gap-4"
        >
          <Link
            to="/entrar"
            className="inline-flex min-h-11 flex-1 items-center justify-center px-2 font-bold sm:flex-none"
          >
            {t("landing.login")}
          </Link>
          <Link
            to="/registro"
            className="tm-btn min-h-11 flex-1 bg-mustard px-4 text-base whitespace-nowrap text-ink sm:flex-none"
          >
            {t("landing.cta")}
          </Link>
        </nav>
      </div>
    </header>
  );
}
