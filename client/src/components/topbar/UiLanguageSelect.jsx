import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { usePreferences } from "../../lib/usePreferences.js";

const LANGS = [
  { code: "es", short: "ES", name: "Español" },
  { code: "en", short: "EN", name: "English" },
];

// Selector compacto del idioma de la interfaz (ES / EN). Es el mismo dato que "Idioma de la
// interfaz" en Perfil; la etiqueta es distinta para que los E2E encuentren un solo campo con ese nombre.
// `local` (pantallas sin sesión): cambia el idioma sólo en el navegador, sin tocar el perfil.
// Funciona como un <select>, pero con su propia lista: sale del botón sin corte (el botón pierde las
// esquinas de abajo y la lista las de arriba), del mismo ancho, con renglones más bajos que el botón,
// las opciones centradas y la marcada en naranja (la que tiene el cursor o el foco del teclado).
// Se abre con clic o con las flechas, se elige con Enter o Espacio y se cierra con Escape o tocando afuera.
export default function UiLanguageSelect({ value, local = false }) {
  const { t, lang, setLang } = useI18n();
  const { chooseLanguage: saveLanguage } = usePreferences();
  const chooseLanguage = local ? setLang : saveLanguage;
  const current = (local ? lang : value) ?? lang;
  const listId = useId();
  const root = useRef(null);
  const button = useRef(null);
  const list = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = LANGS.find((item) => item.code === current) ?? LANGS[0];

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    list.current?.focus();
    function onPointer(event) {
      if (!root.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  function show() {
    setActive(LANGS.indexOf(selected));
    setOpen(true);
  }

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  function choose(code) {
    if (code !== current) {
      chooseLanguage(code);
    }
    close();
  }

  function onButtonKey(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      show();
    }
  }

  function onListKey(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (index + step + LANGS.length) % LANGS.length);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(LANGS[active].code);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-label={`${t("topbar.uiLanguage")}: ${selected.name}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onButtonKey}
        className={`flex h-11 cursor-pointer items-center rounded-2xl border border-border bg-raised pr-8 pl-3.5 text-sm font-extrabold text-text transition-[border-radius] duration-200 ease-out ${
          open ? "rounded-b-none border-b-transparent" : ""
        }`}
      >
        {selected.short}
      </button>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-5.5 right-2.5 h-4 w-4 -translate-y-1/2"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
      {open && (
        <div
          ref={list}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={t("topbar.uiLanguage")}
          aria-activedescendant={`${listId}-${LANGS[active].code}`}
          onKeyDown={onListKey}
          className="absolute inset-x-0 top-full z-50 -mt-px flex flex-col gap-0.5 rounded-b-2xl border border-t-0 border-border bg-raised px-1 pt-0.5 pb-1 shadow-card outline-none"
        >
          {LANGS.map((item, index) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: el teclado lo maneja la lista (onListKey).
            <div
              key={item.code}
              id={`${listId}-${item.code}`}
              role="option"
              tabIndex={-1}
              lang={item.code}
              aria-selected={item.code === current}
              aria-label={item.name}
              onClick={() => choose(item.code)}
              onPointerEnter={() => setActive(index)}
              className={`flex min-h-7 cursor-pointer items-center justify-center rounded-lg text-sm font-medium transition-colors duration-300 ease-out ${
                index === active ? "bg-orange text-ink" : "text-text"
              }`}
            >
              {item.short}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
