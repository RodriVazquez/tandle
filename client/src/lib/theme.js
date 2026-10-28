import { useEffect } from "react";
import { useI18n } from "../i18n/index.jsx";
import { useMe } from "./api.js";

const STORAGE_KEY = "tandem.theme";
const PREFERENCES = new Set(["system", "light", "dark"]);

let systemQuery = null;
let systemListener = null;

function systemPrefersDark() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function setDataTheme(dark) {
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}

function stopFollowingSystem() {
  if (systemQuery && systemListener) {
    systemQuery.removeEventListener("change", systemListener);
  }
  systemQuery = null;
  systemListener = null;
}

// Guarda la preferencia y la aplica. El script inline de index.html hace lo mismo antes del
// primer pintado; esto la mantiene al día mientras la app corre.
export function applyTheme(pref) {
  const preference = PREFERENCES.has(pref) ? pref : "system";
  try {
    window.localStorage.setItem(STORAGE_KEY, preference);
  } catch {
    // Modo privado: la preferencia vale sólo para esta pestaña.
  }
  stopFollowingSystem();
  if (preference === "system") {
    setDataTheme(systemPrefersDark());
    if (window.matchMedia) {
      systemQuery = window.matchMedia("(prefers-color-scheme: dark)");
      systemListener = (event) => setDataTheme(event.matches);
      systemQuery.addEventListener("change", systemListener);
    }
    return;
  }
  setDataTheme(preference === "dark");
}

// Al arrancar la app: aplica la preferencia guardada y, si es "system", empieza a seguir los
// cambios de modo claro/oscuro del dispositivo en cualquier pantalla (no sólo en Perfil).
export function startTheme() {
  let stored = null;
  try {
    stored = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Sin almacenamiento: se usa "system".
  }
  applyTheme(stored ?? "system");
}

// Con el usuario cargado, el perfil manda: tema e idioma de UI viajan entre dispositivos.
export function useSyncPreferences() {
  const { data: user } = useMe();
  const { setLang } = useI18n();
  const theme = user?.theme;
  const uiLanguage = user?.uiLanguage;

  useEffect(() => {
    if (theme) {
      applyTheme(theme);
    }
  }, [theme]);

  useEffect(() => {
    if (uiLanguage) {
      setLang(uiLanguage);
    }
  }, [uiLanguage, setLang]);
}
