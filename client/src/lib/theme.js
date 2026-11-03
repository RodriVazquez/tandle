import { useEffect } from "react";
import { useI18n } from "../i18n/index.jsx";
import { useMe } from "./api.js";
import { startMotion } from "./motion.js";

const STORAGE_KEY = "tandle.theme";
const PREFERENCES = new Set(["system", "light", "dark"]);

// Mientras la preferencia es "system": la consulta del modo del dispositivo (se guarda acá para
// que el navegador no la descarte y deje de avisar) y la función que deja de seguirla.
let systemQuery = null;
let stopSystem = null;

function systemPrefersDark() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function setDataTheme(dark) {
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}

function stopFollowingSystem() {
  stopSystem?.();
  stopSystem = null;
  systemQuery = null;
}

// Sigue el modo claro/oscuro del dispositivo. Además del aviso "change", vuelve a mirar el modo
// cada vez que la app vuelve a primer plano: Safari (sobre todo en iPhone) puede no avisar si el
// modo cambió con la app en segundo plano, y las versiones viejas sólo tienen addListener.
function followSystem() {
  const sync = () => setDataTheme(systemPrefersDark());
  sync();
  const query = window.matchMedia?.("(prefers-color-scheme: dark)");
  systemQuery = query;
  if (query?.addEventListener) {
    query.addEventListener("change", sync);
  } else {
    query?.addListener?.(sync);
  }
  const onVisible = () => {
    if (document.visibilityState === "visible") {
      sync();
    }
  };
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", sync);
  window.addEventListener("pageshow", sync);
  stopSystem = () => {
    if (systemQuery?.removeEventListener) {
      systemQuery.removeEventListener("change", sync);
    } else {
      systemQuery?.removeListener?.(sync);
    }
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", sync);
    window.removeEventListener("pageshow", sync);
  };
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
    followSystem();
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
  // "Reducir animaciones" también se aplica antes de mostrar la primera pantalla.
  startMotion();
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
