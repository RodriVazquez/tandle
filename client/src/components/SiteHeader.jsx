import { Link } from "react-router";
import { useI18n } from "../i18n/index.jsx";
import Logo from "./Logo.jsx";

function UsersIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 19.5c.8-3.3 3.4-5 6.5-5s5.7 1.7 6.5 5" />
      <path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M17.8 14.8c1.9.7 3.2 2.3 3.7 4.7" />
    </svg>
  );
}

function PlansIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <path d="M12 8.5v7M8.5 12h7" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.3-2.5 3.9M12 17.2h.01" />
    </svg>
  );
}

const LINKS = [
  { key: "about", to: "/sobre-nosotros", Icon: UsersIcon },
  { key: "plans", to: "/planes", Icon: PlansIcon },
  { key: "faq", to: "/faq", Icon: HelpIcon },
  { key: "contact", to: "/contacto", Icon: MailIcon },
];

// Barra de navegación de las páginas públicas (Sobre nosotros, Planes, FAQ, Contacto), con el mismo
// estilo que la barra de la app (cuando esa llegue al repo, conviene unificarlas): logo, secciones,
// idioma de la interfaz, entrar y crear cuenta. `active` marca la página actual (fondo suave y una
// rayita naranja); las demás sólo muestran un fondo al pasar el mouse. En celular las secciones
// bajan a una segunda fila, sin íconos, y los botones de cuenta se esconden.
export default function SiteHeader({ active }) {
  const { t, lang, setLang } = useI18n();
  return (
    <header className="relative z-50 mx-auto flex max-w-330 flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-5 sm:px-8">
      <Link to="/" className="flex items-center gap-2.5 font-display tm-title">
        <Logo size="h-11 w-11" />
        {t("app.name")}
      </Link>

      <nav aria-label={t("siteNav.label")} className="order-last w-full md:order-none md:mr-auto md:w-auto">
        <ul className="flex items-center justify-center gap-1">
          {LINKS.map(({ key, to, Icon }) => {
            const current = key === active;
            return (
              <li key={key} className="relative">
                <Link
                  to={to}
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-2 rounded-xl px-2.5 text-base font-semibold whitespace-nowrap transition-colors sm:px-3 duration-200 ease-out ${
                    current ? "bg-orange/25" : "hover:bg-surface"
                  }`}
                >
                  <span className="hidden sm:block">
                    <Icon />
                  </span>
                  {t(`siteNav.${key}`)}
                </Link>
                {current && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-4 -bottom-2 h-1 rounded-full bg-orange"
                  />
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex items-center gap-2 sm:gap-3">
        <label className="relative flex items-center">
          <span className="sr-only">{t("siteNav.language")}</span>
          <select
            value={lang}
            onChange={(event) => setLang(event.target.value)}
            className="min-h-11 appearance-none rounded-xl border-[1.5px] border-border bg-raised pr-9 pl-3.5 font-semibold"
          >
            <option value="es" lang="es">
              ES
            </option>
            <option value="en" lang="en">
              EN
            </option>
          </select>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute right-3 h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </label>
        <Link
          to="/entrar"
          className="tm-press hidden min-h-11 items-center rounded-2xl border-2 border-text px-4 font-bold sm:inline-flex"
        >
          {t("siteNav.login")}
        </Link>
        <Link
          to="/registro"
          className="tm-btn hidden min-h-11 bg-orange px-4 text-base whitespace-nowrap text-ink sm:inline-flex"
        >
          {t("siteNav.register")}
        </Link>
      </div>
    </header>
  );
}
