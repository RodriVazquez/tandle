import { useRef, useState } from "react";
import { useI18n } from "../i18n/index.jsx";

// Orden de día y mes según el idioma de la interfaz.
const ORDER = { es: "dmy", en: "mdy" };

function pad(value) {
  return String(value).padStart(2, "0");
}

// "1995-03-15" → "15/03/1995" (o "03/15/1995" en inglés).
function toText(iso, order) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  if (!match) {
    return "";
  }
  const [, y, m, d] = match;
  return order === "dmy" ? `${d}/${m}/${y}` : `${m}/${d}/${y}`;
}

// Lo escrito → fecha ISO, o "" si todavía no es una fecha válida. Acepta también "1995-03-15".
function toIso(text, order) {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text.trim());
  let y;
  let m;
  let d;
  if (iso) {
    [, y, m, d] = iso;
  } else {
    const parts = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
    if (!parts) {
      return "";
    }
    [, d, m, y] = order === "dmy" ? parts : [parts[0], parts[2], parts[1], parts[3]];
  }
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  if (date.getMonth() !== Number(m) - 1 || date.getDate() !== Number(d)) {
    return "";
  }
  return `${y}-${pad(m)}-${pad(d)}`;
}

// Mientras se escriben números, las barras se agregan solas: 15031995 → 15/03/1995.
function autoFormat(text) {
  if (/^\d{4}-/.test(text)) {
    return text.slice(0, 10);
  }
  const digits = text.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

// Fecha de nacimiento: se puede escribir (dd/mm/aaaa) o elegir con el botón del calendario, que
// abre el selector del navegador. `value` y `onChange` usan la fecha ISO ("1995-03-15"); mientras
// lo escrito no sea una fecha completa, `onChange` recibe "".
// `type` se ignora: el campo visible siempre es de texto.
export default function BirthDateInput({ id, value, onChange, className, type: _type, ...rest }) {
  const { t, lang } = useI18n();
  const order = ORDER[lang] ?? "dmy";
  const [text, setText] = useState(() => toText(value, order));
  const picker = useRef(null);

  function type(next) {
    const formatted = autoFormat(next);
    setText(formatted);
    onChange(toIso(formatted, order));
  }

  function openCalendar() {
    const element = picker.current;
    if (!element) {
      return;
    }
    try {
      element.showPicker?.();
    } catch {
      element.focus();
    }
  }

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="bday"
        placeholder={t("auth.register.birthDatePlaceholder")}
        className={`${className} pr-14`}
        value={text}
        onChange={(event) => type(event.target.value)}
        {...rest}
      />
      <button
        type="button"
        onClick={openCalendar}
        aria-label={t("auth.register.birthDateCalendar")}
        title={t("auth.register.birthDateCalendar")}
        className="absolute top-1/2 right-1.5 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-text-muted transition-colors duration-150 ease-out hover:text-text"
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
          <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
          <path d="M3.5 10h17M8 3v4M16 3v4" />
        </svg>
      </button>
      {/* Selector del navegador, invisible: sólo se abre desde el botón. */}
      <input
        ref={picker}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute right-3 bottom-0 h-0 w-0 opacity-0"
        value={toIso(text, order)}
        onChange={(event) => {
          setText(toText(event.target.value, order));
          onChange(event.target.value);
        }}
      />
    </div>
  );
}
