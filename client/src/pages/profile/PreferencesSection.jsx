import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { applyTheme } from "../../lib/theme.js";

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

// Tema e idioma de la interfaz: se aplican al instante y se guardan en el perfil.
export default function PreferencesSection({ user }) {
  const { t, lang, setLang } = useI18n();
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (body) => api.patch("/api/me/profile", body),
    onSuccess: (data) => queryClient.setQueryData(["me"], data.user),
  });

  // Lo elegido se refleja al instante (la píldora se desliza sin esperar al servidor).
  const [selected, setSelected] = useState(user.theme);
  const selectedIndex = Math.max(
    0,
    THEMES.findIndex((option) => option.value === selected),
  );

  function chooseTheme(theme) {
    setSelected(theme);
    applyTheme(theme);
    save.mutate({ theme });
  }

  function chooseLanguage(uiLanguage) {
    setLang(uiLanguage);
    save.mutate({ uiLanguage });
  }

  return (
    <section data-theme="light" className="tm-card flex flex-col gap-3.5 bg-sky p-5">
      <h2 className="tm-section">{t("profile.preferences")}</h2>
      <div className="flex flex-col gap-2">
        <span id="profile-theme-label" className="text-sm font-bold text-text-muted">
          {t("profile.theme.label")}
        </span>
        <div
          role="radiogroup"
          aria-labelledby="profile-theme-label"
          className="group relative grid grid-cols-3 gap-1 rounded-button bg-cream/55 p-1"
        >
          {/* Píldora amarilla que se desliza hasta la opción elegida. El marco de foco (sólo con teclado)
              va en la píldora, así se mueve junto con ella. */}
          <span
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-1 rounded-2xl bg-mustard outline-offset-2 transition-transform duration-400 ease-smooth group-has-[input:focus-visible]:outline-3 group-has-[input:focus-visible]:outline-orange"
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
                className={`relative flex min-h-12 cursor-pointer items-center justify-center rounded-2xl px-2 text-center transition-colors duration-200 ease-out ${
                  checked ? "font-extrabold text-ink" : "font-bold text-text/75 hover:text-ink"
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
            className="tm-field w-full cursor-pointer appearance-none border-outline pr-12 font-semibold"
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
      {save.error && (
        <p role="alert" className="font-semibold text-danger">
          {t("common.error")}
        </p>
      )}
    </section>
  );
}
