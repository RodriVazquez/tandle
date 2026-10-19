import { useMutation, useQueryClient } from "@tanstack/react-query";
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

  function chooseTheme(theme) {
    applyTheme(theme);
    save.mutate({ theme });
  }

  function chooseLanguage(uiLanguage) {
    setLang(uiLanguage);
    save.mutate({ uiLanguage });
  }

  return (
    <section className="flex flex-col gap-4 rounded-card bg-surface p-4 shadow-card">
      <h2 className="text-xl font-semibold">{t("profile.preferences")}</h2>
      <div className="flex flex-col gap-2">
        <span id="profile-theme-label" className="font-semibold">
          {t("profile.theme.label")}
        </span>
        <div
          role="radiogroup"
          aria-labelledby="profile-theme-label"
          className="grid grid-cols-3 gap-2"
        >
          {THEMES.map((option) => {
            const checked = user.theme === option.value;
            return (
              <label
                key={option.value}
                className={`flex min-h-11 cursor-pointer items-center justify-center rounded-full border px-3 text-center transition-transform duration-150 ease-out focus-within:outline-3 focus-within:outline-primary active:scale-95 ${
                  checked
                    ? "border-primary-strong bg-primary-strong font-semibold text-on-primary"
                    : "border-border text-text"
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
      <div className="flex flex-col gap-1">
        <label htmlFor="profile-ui-language" className="font-semibold">
          {t("profile.uiLanguage")}
        </label>
        <select
          id="profile-ui-language"
          lang={lang}
          className="min-h-11 w-full rounded-input border border-border bg-surface px-3 text-text focus:border-primary"
          value={user.uiLanguage}
          onChange={(event) => chooseLanguage(event.target.value)}
        >
          {UI_LANGUAGES.map((option) => (
            <option key={option.value} value={option.value} lang={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {save.error && (
        <p role="alert" className="text-danger">
          {t("common.error")}
        </p>
      )}
    </section>
  );
}
