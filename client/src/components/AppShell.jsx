import { Link, NavLink, Outlet, useLocation } from "react-router";
import { useI18n } from "../i18n/index.jsx";
import TabIcon, { TABS } from "./NavTabs.jsx";
import PageTransition from "./PageTransition.jsx";
import TopBar from "./topbar/TopBar.jsx";

// Pantallas que en tablet y escritorio usan todo el ancho (las demás siguen en la columna de 480px
// del celular). Se agregan a medida que cada pantalla tiene su versión de escritorio.
const WIDE_PATHS = new Set([
  "/descubrir",
  "/practicar",
  "/practicar/tarjetas",
  "/practicar/tutor",
  "/amigos",
  "/perfil",
  "/admin",
]);

// Mismos colores que la barra de escritorio (TopBar): la pestaña activa en el color del texto y peso
// 800, con la marca de acento pegada al borde; las otras en gris.
// Administración se abre desde Perfil: ahí la pestaña Perfil sigue marcada.
const TAB_ALIASES = { "/perfil": ["/admin"] };

function tabClass({ isActive }) {
  const base =
    "group relative flex min-h-14 flex-1 flex-col items-center gap-0.5 pt-3.5 text-xs transition-colors duration-200 ease-out active:opacity-70";
  return `${base} ${isActive ? "font-extrabold text-text" : "font-semibold text-text-muted hover:text-text"}`;
}

export function TabPlaceholder({ titleKey }) {
  const { t } = useI18n();
  return (
    <section className="flex flex-col gap-2">
      <h1 className="tm-title">{t(titleKey)}</h1>
      <p className="text-text-muted">{t("common.comingSoon")}</p>
    </section>
  );
}

export function NotFound() {
  const { t } = useI18n();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-4 px-5">
      <h1 className="tm-title">{t("common.notFound")}</h1>
      <Link to="/" className="inline-flex min-h-11 items-center font-bold underline">
        {t("app.name")}
      </Link>
    </main>
  );
}

export default function AppShell() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  // La ficha de cada amigo (/amigos/:id) también usa todo el ancho.
  const wide = WIDE_PATHS.has(pathname) || pathname.startsWith("/amigos/");
  return (
    <div className="min-h-dvh bg-bg text-text">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-raised focus:px-4 focus:py-2"
      >
        {t("common.skip")}
      </a>
      <TopBar />
      <main
        id="contenido"
        className={`mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 pt-7.5 pb-22 md:min-h-[calc(100dvh-4.5rem-1px)] md:pt-9 md:pb-12 ${
          wide ? "md:max-w-350 md:px-6 lg:px-8" : ""
        }`}
      >
        <PageTransition className="flex flex-1 flex-col">
          <Outlet />
        </PageTransition>
      </main>
      <nav
        aria-label={t("nav.label")}
        className="fixed inset-x-0 bottom-0 border-t border-border bg-raised pb-3.5 md:hidden"
      >
        <ul className="mx-auto flex w-full max-w-[480px] px-5">
          {TABS.map((tab) => {
            const alias = (TAB_ALIASES[tab.to] ?? []).some((path) => pathname.startsWith(path));
            return (
              <li key={tab.to} className="flex flex-1">
                <NavLink
                  to={tab.to}
                  className={({ isActive }) => tabClass({ isActive: isActive || alias })}
                >
                  {({ isActive: linkActive }) => {
                    const isActive = linkActive || alias;
                    return (
                      <>
                        <span
                          aria-hidden="true"
                          className={`absolute -top-0.5 h-1 w-7.5 rounded-b-sm bg-nav-active transition-transform duration-300 ease-smooth ${
                            isActive ? "scale-x-100" : "scale-x-0"
                          }`}
                        />
                        <TabIcon name={tab.icon} />
                        <span>{t(tab.key)}</span>
                      </>
                    );
                  }}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
