import { useI18n } from "../../i18n/index.jsx";
import { usePreferences } from "../../lib/usePreferences.js";

// Selector compacto del idioma de la interfaz (ES / EN). Es el mismo dato que "Idioma de la
// interfaz" en Perfil; la etiqueta es distinta para que los E2E encuentren un solo campo con ese nombre.
// `local` (pantallas sin sesión): cambia el idioma sólo en el navegador, sin tocar el perfil.
export default function UiLanguageSelect({ value, local = false }) {
  const { t, lang, setLang } = useI18n();
  const { chooseLanguage: saveLanguage } = usePreferences();
  const chooseLanguage = local ? setLang : saveLanguage;
  return (
    <div className="relative">
      <select
        aria-label={t("topbar.uiLanguage")}
        value={local ? lang : value}
        onChange={(event) => chooseLanguage(event.target.value)}
        className="h-11 cursor-pointer appearance-none rounded-2xl border border-border bg-raised pr-8 pl-3.5 text-sm font-extrabold text-text"
      >
        <option value="es" lang="es">
          ES
        </option>
        <option value="en" lang="en">
          EN
        </option>
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </div>
  );
}
