import { useI18n } from "../../i18n/index.jsx";
import { usePreferences } from "../../lib/usePreferences.js";
import MotionSwitch from "./MotionSwitch.jsx";

const THEMES = [
  { value: "system", key: "profile.theme.system" },
  { value: "light", key: "profile.theme.light" },
  { value: "dark", key: "profile.theme.dark" },
];

// Los nombres de los idiomas se muestran en su propio idioma, sin traducir.
const UI_LANGUAGES = [
  { value: "es", label: "Español" },
  { value: "en", label: "English" },
];

// Tema e idioma de la interfaz: se aplican al instante y se guardan en el perfil (usePreferences,
// el mismo que usa la barra superior de escritorio). `plain`: tarjeta con el fondo de la página
// (escritorio) en lugar de la celeste; `children` va al pie (cerrar sesión, eliminar cuenta).
export default function PreferencesSection({ user, plain = false, children }) {
  const { t, lang } = useI18n();
  const { chooseTheme, chooseLanguage, error } = usePreferences();
  const selected = user.theme;
  const selectedIndex = Math.max(
    0,
    THEMES.findIndex((option) => option.value === selected),
  );

  return (
    <section
      data-theme={plain ? undefined : "light"}
      className={
        plain
          ? "flex h-full min-h-0 flex-col gap-3.5 overflow-y-auto rounded-card border border-border bg-raised p-5 shadow-soft short:gap-2 xl:p-6"
          : "tm-card flex flex-col gap-3.5 bg-sky p-5"
      }
    >
      <h2 className="tm-section">{t("profile.preferences")}</h2>
      <div className="flex flex-col gap-2">
        <span id="profile-theme-label" className="text-sm font-bold text-text-muted">
          {t("profile.theme.label")}
        </span>
        <div
          role="radiogroup"
          aria-labelledby="profile-theme-label"
          className={`group relative grid grid-cols-3 gap-1 rounded-button p-1 ${plain ? "border border-border" : "bg-cream/55"}`}
        >
          {/* Píldora amarilla que se desliza hasta la opción elegida. El marco de foco (sólo con teclado)
              va en la píldora, así se mueve junto con ella. */}
          <span
            aria-hidden="true"
            className={`absolute top-1 bottom-1 left-1 rounded-2xl ${plain ? "bg-primary-strong" : "bg-mustard"} outline-offset-2 transition-transform duration-400 ease-smooth group-has-[input:focus-visible]:outline-3 group-has-[input:focus-visible]:outline-orange`}
            style={{
              width: "calc((100% - 1rem) / 3)",
              transform: `translateX(calc(${selectedIndex * 100}% + ${selectedIndex * 0.25}rem))`,
            }}
          />
          {THEMES.map((option) => {
            const checked = selected === option.value;
            return (
              <label
                key={option.value}
                className={`relative flex min-h-12 cursor-pointer ${plain ? "short:min-h-10" : ""} items-center justify-center rounded-2xl px-2 text-center transition-colors duration-200 ease-out ${
                  checked
                    ? `font-extrabold ${plain ? "text-on-primary" : "text-ink"}`
                    : `font-bold ${plain ? "text-text-muted hover:text-text" : "text-text/75 hover:text-ink"}`
                }`}
              >
                <input
                  type="radio"
                  name="profile-theme"
                  value={option.value}
                  checked={checked}
                  onChange={() => chooseTheme(option.value)}
                  className="sr-only"
                />
                {t(option.key)}
              </label>
            );
          })}
        </div>
      </div>
      <div className="mt-1.5 flex flex-col gap-2">
        <label htmlFor="profile-ui-language" className="text-sm font-bold text-text-muted">
          {t("profile.uiLanguage")}
        </label>
        <div className="relative">
          <select
            id="profile-ui-language"
            lang={lang}
            className={`tm-field w-full cursor-pointer appearance-none border-outline pr-12 font-semibold ${plain ? "short:min-h-11 short:py-2" : ""}`}
            value={user.uiLanguage}
            onChange={(event) => chooseLanguage(event.target.value)}
          >
            {UI_LANGUAGES.map((option) => (
              <option key={option.value} value={option.value} lang={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="pointer-events-none absolute top-1/2 right-4.5 h-5 w-5 -translate-y-1/2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
      </div>
      <MotionSwitch plain={plain} />
      {error && (
        <p role="alert" className="font-semibold text-danger">
          {t("common.error")}
        </p>
      )}
      {children}
    </section>
  );
}
