import { useMemo, useState } from "react";
import FieldHint from "../../components/FieldHint.jsx";
import { useI18n } from "../../i18n/index.jsx";
import useTypewriter from "./useTypewriter.js";

const REASON_MAX = 100;

// Sugerencias que se escriben solas en el campo "Motivo", cada una con su color (tokens
// `reason-*` de styles.css). Con Tab (y el campo vacío) se escribe la que se está mostrando.
const REASONS = [
  { key: "love", color: "text-reason-love" },
  { key: "bug", color: "text-reason-bug" },
  { key: "suggestion", color: "text-reason-suggestion" },
  { key: "idea", color: "text-reason-idea" },
  { key: "account", color: "text-reason-account" },
];

// Campo "Motivo": `inputProps` trae id, valor, onChange y aria del formulario; `onSuggest` escribe
// la sugerencia actual en el campo.
export default function ReasonField({ inputProps, onSuggest, error }) {
  const { t } = useI18n();
  const [focused, setFocused] = useState(false);
  const empty = inputProps.value === "";
  const texts = useMemo(() => REASONS.map(({ key }) => t(`contact.reasons.${key}`)), [t]);
  const typed = useTypewriter(texts, empty);

  function handleKeyDown(event) {
    if (event.key === "Tab" && !event.shiftKey && empty) {
      event.preventDefault();
      onSuggest(texts[typed.index]);
    }
  }

  return (
    <div className="flex flex-col gap-2.5 lg:gap-2">
      <label htmlFor={inputProps.id} className="font-semibold">
        {t("contact.reason")}
      </label>
      <div
        className="relative"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <input
          {...inputProps}
          type="text"
          autoComplete="off"
          maxLength={REASON_MAX}
          required
          onKeyDown={handleKeyDown}
          className="tm-field w-full border-outline lg:min-h-12"
        />
        {/* Sugerencia que se escribe sola (hace de placeholder), con su color y un cursor. */}
        {empty && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 right-5 left-5 flex items-center overflow-hidden text-[1.0625rem] font-semibold whitespace-pre ${REASONS[typed.index].color}`}
          >
            {typed.shown}
            <span className="ml-0.5 inline-block h-[1.15em] w-0.5 rounded-full bg-current tm-caret" />
          </span>
        )}
      </div>
      {/* La ayuda de Tab sólo tiene sentido con teclado (no en pantallas táctiles). */}
      <div className="[@media(hover:none)]:hidden">
        <FieldHint open={focused && empty} id="contact-reason-hint">
          {t("contact.reasonHint")}
        </FieldHint>
      </div>
      {error}
    </div>
  );
}
