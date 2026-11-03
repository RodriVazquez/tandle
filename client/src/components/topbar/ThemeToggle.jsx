import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { applyTheme } from "../../lib/theme.js";
import { usePreferences } from "../../lib/usePreferences.js";

const SUN =
  "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4";
const MOON = "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z";

const OPTIONS = [
  { value: "light", key: "topbar.light", path: SUN },
  { value: "dark", key: "topbar.dark", path: MOON },
];

// Sol y luna de la barra superior. Si la preferencia es "Sistema", se marca el modo que se ve ahora;
// tocar uno lo fija (en Perfil se puede volver a "Sistema"). Una píldora se desliza hasta el elegido,
// como en Preferencias.
// `local` (pantallas sin sesión, como entrar o registrarse): se aplica y se guarda sólo en el
// navegador, sin tocar el perfil.
export default function ThemeToggle({ theme, local = false }) {
  const { t } = useI18n();
  const { chooseTheme: saveTheme } = usePreferences();
  const [localTheme, setLocalTheme] = useState(null);
  const chooseTheme = local
    ? (value) => {
        applyTheme(value);
        setLocalTheme(value);
      }
    : saveTheme;
  const current = local ? (localTheme ?? "system") : theme;
  const shown =
    current === "system"
      ? document.documentElement.getAttribute("data-theme") === "dark"
        ? "dark"
        : "light"
      : current;
  return (
    <fieldset className="relative m-0 flex min-w-0 gap-1 rounded-2xl border border-border bg-raised p-1">
      <legend className="sr-only">{t("topbar.theme")}</legend>
      <span
        aria-hidden="true"
        className={`absolute top-1 left-1 h-9 w-9 rounded-xl bg-primary-strong transition-transform duration-400 ease-smooth ${
          shown === "dark" ? "translate-x-10" : "translate-x-0"
        }`}
      />
      {OPTIONS.map((option) => {
        const active = shown === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            aria-label={t(option.key)}
            onClick={() => chooseTheme(option.value)}
            className={`relative flex h-9 w-9 items-center justify-center rounded-xl transition-colors duration-300 ease-out ${
              active ? "text-on-primary" : "text-text-muted hover:text-text"
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={option.path} />
            </svg>
          </button>
        );
      })}
    </fieldset>
  );
}
