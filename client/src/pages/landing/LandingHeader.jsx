import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useI18n } from "../../i18n/index.jsx";

const LANGS = [
  ["es", "Español"],
  ["en", "English"],
  ["fr", "Français"],
  ["zh", "中文"],
  ["it", "Italiano"],
  ["pt", "Português"],
  ["de", "Deutsch"],
  ["ko", "한국어"],
  ["sv", "Svenska"],
  ["ja", "日本語"],
];

const STORAGE_KEY = "tandle-lang";

function readSaved() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) || "es";
  } catch {
    return "es";
  }
}

// Encabezado de la landing: logo, selector de idioma de la página y "Crear cuenta".
// El selector guarda la elección (como en el diseño original); los textos no cambian con él.
export default function LandingHeader() {
  const { t } = useI18n();
  const [lang, setLang] = useState(readSaved);
  const box = useRef(null);

  useEffect(() => {
    function onClick(e) {
      if (box.current?.open && !box.current.contains(e.target)) box.current.open = false;
    }
    function onKey(e) {
      if (e.key === "Escape" && box.current) box.current.open = false;
    }
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function choose(code) {
    setLang(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Sin almacenamiento la elección dura hasta recargar.
    }
    if (box.current) box.current.open = false;
  }

  return (
    <header className="relative z-50 mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-5 py-6 sm:px-8">
      <a
        href="#inicio"
        className="flex items-center gap-2.5 font-display text-[28px] font-extrabold tracking-tight"
      >
        <svg
          width="44"
          height="44"
          viewBox="0 0 64 64"
          aria-hidden="true"
          style={{
            filter:
              "drop-shadow(0 1px 1px rgba(28,12,29,.08)) drop-shadow(0 6px 10px rgba(106,59,184,.16)) drop-shadow(0 14px 22px rgba(106,59,184,.14))",
          }}
        >
          <defs>
            <clipPath id="tlg">
              <rect x="0" y="0" width="64" height="32" />
            </clipPath>
          </defs>
          <rect x="3" y="3" width="58" height="58" rx="18" fill="#fff" />
          <circle cx="25" cy="32" r="11" fill="none" stroke="#6A3BB8" strokeWidth="6.5" />
          <circle cx="39" cy="32" r="11" fill="none" stroke="#F28A1E" strokeWidth="6.5" />
          <g clipPath="url(#tlg)">
            <circle cx="25" cy="32" r="11" fill="none" stroke="#fff" strokeWidth="10" />
            <circle cx="25" cy="32" r="11" fill="none" stroke="#6A3BB8" strokeWidth="6.5" />
          </g>
        </svg>
        {t("app.name")}
      </a>

      <nav
        aria-label={t("landing.nav")}
        className="flex items-center gap-3 text-[13px] font-bold uppercase tracking-[0.14em] sm:gap-8"
      >
        <details ref={box} className="relative">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg bg-white px-3.5 py-2.5 shadow-[0_6px_16px_rgba(28,12,29,.08)]">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#6A3BB8"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
            </svg>
            <span className="hidden sm:inline">{t("landing.language")}</span>
            <span className="sm:hidden">{lang.toUpperCase()}</span>
          </summary>
          <ul className="absolute right-0 top-[calc(100%+8px)] z-[60] min-w-[190px] rounded-2xl bg-white py-2 shadow-[0_20px_44px_rgba(28,12,29,.16)]">
            {LANGS.map(([code, name]) => {
              const active = code === lang;
              return (
                <li key={code}>
                  <button
                    type="button"
                    lang={code}
                    aria-pressed={active}
                    onClick={() => choose(code)}
                    className={`block w-full whitespace-nowrap px-[18px] py-[9px] text-left text-sm normal-case tracking-normal hover:bg-[#F3EAFB] ${active ? "bg-[#F3EAFB] font-extrabold text-violeta" : "font-semibold"}`}
                  >
                    {name}
                  </button>
                </li>
              );
            })}
          </ul>
        </details>

        <Link
          to="/registro"
          className="rounded-lg bg-miel px-5 py-3 transition hover:brightness-95"
        >
          {t("landing.cta")}
        </Link>
      </nav>
    </header>
  );
}
