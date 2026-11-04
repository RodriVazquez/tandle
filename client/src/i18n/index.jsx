import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import en from "./en.json";
import es from "./es.json";

const STORAGE_KEY = "tandle.lang";
const dictionaries = { es, en };

const I18nContext = createContext(null);

function readStoredLang() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "es" || stored === "en" ? stored : null;
  } catch {
    return null;
  }
}

function initialLang() {
  const stored = readStoredLang();
  if (stored) {
    return stored;
  }
  const browser = typeof navigator === "undefined" ? "" : (navigator.language ?? "");
  return browser.toLowerCase().startsWith("en") ? "en" : "es";
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next) => {
    if (next !== "es" && next !== "en") {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Modo privado: el idioma vale sólo para esta pestaña.
    }
    setLangState(next);
  }, []);

  // Con `count` igual a 1 se usa la variante "<clave>.one" si existe ("1 conexión" y no "1 conexiones").
  const t = useCallback(
    (key, vars) => {
      const singular = vars?.count === 1 ? dictionaries[lang][`${key}.one`] : undefined;
      const template = singular ?? dictionaries[lang][key];
      if (template === undefined) {
        if (import.meta.env.DEV) {
          console.warn(`i18n: falta la clave "${key}" en ${lang}`);
        }
        return key;
      }
      if (!vars) {
        return template;
      }
      return template.replace(/\{(\w+)\}/g, (match, name) =>
        vars[name] === undefined ? match : String(vars[name]),
      );
    },
    [lang],
  );

  const value = useMemo(() => ({ t, lang, setLang }), [t, lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n debe usarse dentro de I18nProvider");
  }
  return context;
}
