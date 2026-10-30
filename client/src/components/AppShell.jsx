import { Link, NavLink, Outlet } from "react-router";
import { useI18n } from "../i18n/index.jsx";
import PageTransition from "./PageTransition.jsx";

const ICON_PATHS = {
  discover: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M15.5 8.5l-2 5-5 2 2-5z"],
  friends: [
    "M12.2 9a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0Z",
    "M3.5 19c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5",
    "M19.5 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
    "M16 14c3 0 5 1.8 5 4.8",
  ],
  practice: [
    "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z",
  ],
  profile: ["M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z", "M5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5"],
};

const TABS = [
  { to: "/descubrir", key: "nav.discover", icon: "discover" },
  { to: "/amigos", key: "nav.friends", icon: "friends" },
  { to: "/practicar", key: "nav.practice", icon: "practice" },
  { to: "/perfil", key: "nav.profile", icon: "profile" },
];

function TabIcon({ name }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICON_PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

// Pestaña activa: color de acento de la barra (más intenso en el tema claro), peso 800 y una
// marca fina del mismo color pegada al borde superior.
function tabClass({ isActive }) {
  const base =
    "group relative flex min-h-14 flex-1 flex-col items-center gap-0.5 pt-3.5 text-xs transition-colors duration-200 ease-out active:opacity-70";
  return `${base} ${isActive ? "font-extrabold text-nav-active-text" : "font-semibold text-text-muted hover:text-text"}`;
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
  return (
    <div className="min-h-dvh bg-bg text-text">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-raised focus:px-4 focus:py-2"
      >
        {t("common.skip")}
      </a>
      <main
        id="contenido"
        className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 pt-7.5 pb-22"
      >
        <PageTransition className="flex flex-1 flex-col">
          <Outlet />
        </PageTransition>
      </main>
      <nav
        aria-label={t("nav.label")}
        className="fixed inset-x-0 bottom-0 border-t-2 border-border bg-bg pb-3.5"
      >
        <ul className="mx-auto flex w-full max-w-[480px] px-5">
          {TABS.map((tab) => (
            <li key={tab.to} className="flex flex-1">
              <NavLink to={tab.to} className={tabClass}>
                {({ isActive }) => (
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
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
