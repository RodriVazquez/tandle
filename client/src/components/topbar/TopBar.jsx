import { Link, NavLink } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { useMe } from "../../lib/api.js";
import Logo from "../Logo.jsx";
import TabIcon, { ADMIN_TAB, TABS } from "../NavTabs.jsx";
import StreakBadge from "../StreakBadge.jsx";
import PracticingPill from "./PracticingPill.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import UiLanguageSelect from "./UiLanguageSelect.jsx";
import UserChip from "./UserChip.jsx";

// Pestaña de la barra superior: icono y nombre (en tablet sólo el icono, el nombre queda para
// lectores de pantalla). La activa lleva fondo suave y una marca de acento pegada abajo.
function tabClass({ isActive }) {
  const base =
    "relative flex min-h-11 items-center gap-2 rounded-2xl px-3 font-display text-base transition-colors duration-200 ease-out xl:px-4";
  return `${base} ${isActive ? "bg-surface font-extrabold text-text" : "font-bold text-text-muted hover:text-text"}`;
}

// Barra superior de tablet y escritorio (desde md). En celular no se muestra: ahí sigue la barra
// inferior de AppShell. Logo, pestañas y, a la derecha, idiomas que practica, racha, idioma de la
// interfaz, modo claro/oscuro y la persona logueada con su plan. Fondo sólido, sin backdrop-blur:
// el desenfoque encierra los `position: fixed` de adentro (la capa que cierra la racha al tocar afuera).
// `locked` (el primer test de nivel, que es obligatorio): la barra se ve igual, pero el logo, las
// pestañas y la persona no navegan, y un texto avisa que primero hay que terminar el test.
export default function TopBar({ locked = false }) {
  const { t } = useI18n();
  const { data: user } = useMe();
  return (
    <header className="sticky top-0 z-30 hidden border-b border-border bg-raised md:block">
      <div className="mx-auto flex h-18 w-full max-w-350 items-center gap-3 px-6 lg:gap-5 lg:px-8">
        {locked ? (
          <span className="flex shrink-0 items-center gap-2.5">
            <Logo size="h-10 w-10" />
            <span className="hidden font-display text-2xl font-extrabold tracking-tight lg:inline">
              {t("app.name")}
            </span>
          </span>
        ) : (
          <Link
            to="/descubrir"
            aria-label={t("topbar.home")}
            className="flex shrink-0 items-center gap-2.5"
          >
            <Logo size="h-10 w-10" />
            <span
              aria-hidden="true"
              className="hidden font-display text-2xl font-extrabold tracking-tight lg:inline"
            >
              {t("app.name")}
            </span>
          </Link>
        )}
        <nav aria-label={t("nav.label")} className="lg:ml-4">
          <ul className="flex gap-1">
            {(user?.role === "admin" ? [...TABS, ADMIN_TAB] : TABS).map((tab) => (
              <li key={tab.to}>
                {locked ? (
                  <span
                    aria-disabled="true"
                    title={t("placement.lockedNav")}
                    className={`${tabClass({ isActive: false })} cursor-not-allowed opacity-50 hover:text-text-muted`}
                  >
                    <TabIcon name={tab.icon} className="h-5 w-5" />
                    <span className="sr-only xl:not-sr-only">{t(tab.key)}</span>
                  </span>
                ) : (
                  <NavLink to={tab.to} className={tabClass}>
                    {({ isActive }) => (
                      <>
                        <TabIcon name={tab.icon} className="h-5 w-5" />
                        <span className="sr-only xl:not-sr-only">{t(tab.key)}</span>
                        <span
                          aria-hidden="true"
                          className={`absolute inset-x-3 -bottom-3.5 h-1 rounded-t-sm bg-nav-active transition-transform duration-300 ease-smooth ${
                            isActive ? "scale-x-100" : "scale-x-0"
                          }`}
                        />
                      </>
                    )}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>
        {locked && (
          <p className="hidden text-sm font-semibold text-text-muted lg:block">
            {t("placement.lockedNav")}
          </p>
        )}
        {user && (
          <div className="ml-auto flex items-center gap-2 lg:gap-2.5">
            {/* Con la pestaña Admin la barra tiene una pestaña más: la píldora aparece más ancho. */}
            <div
              className={
                user.role === "admin" ? "hidden min-[1560px]:block" : "hidden min-[1380px]:block"
              }
            >
              <PracticingPill user={user} />
            </div>
            <StreakBadge testId={null} flat />
            <UiLanguageSelect value={user.uiLanguage} />
            <ThemeToggle theme={user.theme} />
            <UserChip user={user} locked={locked} />
          </div>
        )}
      </div>
    </header>
  );
}
