import { Link, NavLink, Outlet } from "react-router";
import { useI18n } from "../i18n/index.jsx";
import StreakBadge from "./StreakBadge.jsx";

const ICON_PATHS = {
  discover: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm3.5 5.5-2 5-5 2 2-5 5-2Z",
  friends:
    "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 20a5 5 0 0 0-4-4.9",
  practice: "M4 5h16v11H8l-4 4V5Zm4 4h8M8 12h5",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0",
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
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

function tabClass({ isActive }) {
  const base =
    "flex min-h-11 flex-1 flex-col items-center justify-center gap-1 text-sm transition-opacity duration-150 ease-out active:opacity-70";
  return `${base} ${isActive ? "text-primary font-semibold" : "text-text-muted"}`;
}

export function TabPlaceholder({ titleKey }) {
  const { t } = useI18n();
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-bold">{t(titleKey)}</h1>
      <p className="text-text-muted">{t("common.comingSoon")}</p>
    </section>
  );
}

export function NotFound() {
  const { t } = useI18n();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-4 px-4">
      <h1 className="text-2xl font-bold">{t("common.notFound")}</h1>
      <Link to="/" className="inline-flex min-h-11 items-center text-primary underline">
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
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2"
      >
        {t("common.skip")}
      </a>
      <header className="mx-auto flex w-full max-w-[480px] justify-end px-4 pt-3">
        <StreakBadge />
      </header>
      <main id="contenido" className="mx-auto w-full max-w-[480px] px-4 pt-2 pb-24">
        <Outlet />
      </main>
      <nav
        aria-label={t("nav.label")}
        className="fixed inset-x-0 bottom-0 border-t border-border bg-surface"
      >
        <ul className="mx-auto flex w-full max-w-[480px]">
          {TABS.map((tab) => (
            <li key={tab.to} className="flex flex-1">
              <NavLink to={tab.to} className={tabClass}>
                <TabIcon name={tab.icon} />
                <span>{t(tab.key)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
