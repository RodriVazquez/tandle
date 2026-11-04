import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { useI18n } from "../i18n/index.jsx";
import Logo from "./Logo.jsx";
import MotionToggle from "./topbar/MotionToggle.jsx";
import ThemeToggle from "./topbar/ThemeToggle.jsx";
import UiLanguageSelect from "./topbar/UiLanguageSelect.jsx";

// Íconos de las secciones, con el mismo trazo que los de las pestañas de la app (NavTabs.jsx).
const ICONS = {
  start: ["M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19Z"],
  about: [
    "M12.2 9a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0Z",
    "M3.5 19c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5",
    "M19.5 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
    "M16 14c3 0 5 1.8 5 4.8",
  ],
  plans: [
    "M6.5 3.5h11a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3Z",
    "M12 8.5v7M8.5 12h7",
  ],
  faq: [
    "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z",
    "M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.3-2.5 3.9",
    "M12 17.2h.01",
  ],
  contact: [
    "M6 5h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z",
    "m4 7 8 6 8-6",
  ],
};

const LINKS = [
  { key: "start", to: "/" },
  { key: "about", to: "/sobre-nosotros" },
  { key: "plans", to: "/planes" },
  { key: "faq", to: "/faq" },
  { key: "contact", to: "/contacto" },
];

function SectionIcon({ name }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

// Pestañas de escritorio, igual que las de la barra de la app (TopBar), con la letra un poco más
// chica para que entren todas: la actual lleva fondo suave y una marca de acento abajo.
function tabClass({ isActive }) {
  const base =
    "relative flex min-h-11 items-center gap-1.5 rounded-2xl px-2.5 font-display text-[15px] whitespace-nowrap transition-colors duration-200 ease-out";
  return `${base} ${isActive ? "bg-surface font-extrabold text-text" : "font-bold text-text-muted hover:text-text"}`;
}

// Filas del menú desplegable (celular y tablet): ícono y nombre, grandes para tocar.
function menuClass({ isActive }) {
  const base =
    "flex min-h-12 items-center gap-3 rounded-2xl px-4 font-display text-lg transition-colors duration-200 ease-out";
  return `${base} ${isActive ? "bg-surface font-extrabold text-text" : "font-bold text-text-muted hover:text-text"}`;
}

// Entrar y crear cuenta. "Iniciar sesión" lleva el borde de los botones secundarios (en la barra y
// en el menú desplegable), para que no quede como un texto suelto al lado del botón amarillo.
function AccountLinks({ className = "" }) {
  const { t } = useI18n();
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Link
        to="/entrar"
        className="tm-btn min-h-11 flex-1 border-2 border-outline px-4 text-[15px] whitespace-nowrap hover:bg-surface sm:flex-none"
      >
        {t("landing.login")}
      </Link>
      <Link
        to="/registro"
        className="tm-btn min-h-11 flex-1 bg-mustard px-4 text-[15px] whitespace-nowrap text-ink sm:flex-none"
      >
        {t("landing.cta")}
      </Link>
    </div>
  );
}

// Barra de las páginas públicas (landing, Sobre nosotros, Planes, FAQ y Contacto), fija arriba al
// hacer scroll, con el estilo de la barra de la app. En escritorio grande (desde 1280px): logo, las
// secciones con su ícono, detener animaciones, idioma, modo claro/oscuro y entrar/crear cuenta.
// Más angosto, las secciones pasan a un menú hamburguesa que se despliega debajo de la barra (en
// celular también lleva los controles y entrar/crear cuenta). El menú se cierra al elegir una
// sección, con Escape o tocando afuera.
export default function SiteHeader() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const header = useRef(null);
  const toggle = useRef(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: se cierra en cada cambio de página.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    function onPointer(event) {
      if (!header.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    function onKey(event) {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header ref={header} className="sticky top-0 z-50 border-b border-border bg-raised">
      <div className="mx-auto flex h-18 w-full max-w-350 items-center gap-3 px-4 md:px-6 lg:gap-4 lg:px-8">
        <Link
          to="/"
          aria-label={t("siteNav.home")}
          className="mr-auto flex shrink-0 items-center gap-2.5 xl:mr-0"
        >
          <Logo size="h-10 w-10" />
          <span aria-hidden="true" className="font-display text-2xl font-extrabold tracking-tight">
            {t("app.name")}
          </span>
        </Link>

        <nav aria-label={t("siteNav.label")} className="mr-auto hidden xl:block">
          <ul className="flex gap-1">
            {LINKS.map(({ key, to }) => (
              <li key={key}>
                <NavLink to={to} end className={tabClass}>
                  {({ isActive }) => (
                    <>
                      <SectionIcon name={key} />
                      {t(`siteNav.${key}`)}
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-2.5 -bottom-3.5 h-1 rounded-t-sm bg-nav-active transition-transform duration-300 ease-smooth ${
                          isActive ? "scale-x-100" : "scale-x-0"
                        }`}
                      />
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          <MotionToggle />
          <UiLanguageSelect local />
          <ThemeToggle local />
        </div>
        <AccountLinks className="hidden md:flex" />

        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={open ? t("siteNav.closeMenu") : t("siteNav.menu")}
          onClick={() => setOpen((current) => !current)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-raised xl:hidden"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          >
            {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <div
          id={menuId}
          className="absolute inset-x-0 top-full animate-page-in border-b border-border bg-raised shadow-card xl:hidden"
        >
          <nav
            aria-label={t("siteNav.label")}
            className="mx-auto w-full max-w-350 px-4 pt-3 pb-4 md:px-6"
          >
            <ul className="flex flex-col gap-1">
              {LINKS.map(({ key, to }) => (
                <li key={key}>
                  <NavLink to={to} end onClick={() => setOpen(false)} className={menuClass}>
                    <SectionIcon name={key} />
                    {t(`siteNav.${key}`)}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center gap-2 border-t border-border pt-4 sm:hidden">
              <MotionToggle />
              <UiLanguageSelect local />
              <ThemeToggle local />
            </div>
            <AccountLinks className="mt-3 md:hidden" />
          </nav>
        </div>
      )}
    </header>
  );
}
