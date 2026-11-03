import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { useMe } from "../../lib/api.js";
import { AnotherButton, CloseIcon, Spark } from "./SuggestionParts.jsx";
import { useSuggestions } from "./useSuggestions.js";

// Sugerencia justo encima del campo para escribir: una tarjeta (aparece con un "pop") que pide una
// pregunta al abrirse. "Usar" la pone en el campo para editarla o mandarla; "Otra sugerencia" pide
// otra y muestra debajo cuántas quedan, hasta que no quedan más y el botón se apaga. Misma API y
// mismos límites que el panel de escritorio.
// Con `open` y `onOpenChange` (celular) la abre y la cierra el botón de la estrellita que está al
// lado del campo; sin ellos (chat de escritorio durante la videollamada), cerrada es un botón largo.
export default function SuggestionInline({ sessionId, onUse, open: openProp, onOpenChange }) {
  const { t } = useI18n();
  const { data: me } = useMe();
  const controlled = openProp !== undefined;
  const [openState, setOpenState] = useState(false);
  const open = controlled ? openProp : openState;
  const setOpen = controlled ? onOpenChange : setOpenState;
  const [keyword, setKeyword] = useState(null);
  const { ask, remaining, none, errorKey } = useSuggestions(sessionId, () => setKeyword(null));
  const suggestion = ask.data?.suggestion;

  // Abierta, se cierra al tocar en otra parte de la pantalla (no dentro de la tarjeta ni en el campo
  // para escribir, el micrófono o el botón de enviar).
  const card = useRef(null);
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    function onPointer(event) {
      if (card.current?.contains(event.target) || event.target.closest?.("form")) {
        return;
      }
      setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open, setOpen]);

  // Al abrirse desde la estrellita, pide una pregunta si todavía no hay ninguna.
  // biome-ignore lint/correctness/useExhaustiveDependencies: sólo cuando cambia `open`.
  useEffect(() => {
    if (controlled && open && !suggestion && !none && !ask.isPending) {
      ask.mutate();
    }
  }, [open]);

  function openCard() {
    setOpen(true);
    if (!suggestion && !none && !ask.isPending) {
      ask.mutate();
    }
  }

  if (!open && controlled) {
    return null;
  }
  if (!open) {
    return (
      <button
        type="button"
        aria-expanded={false}
        onClick={openCard}
        className="tm-press inline-flex min-h-11 animate-pop-in items-center gap-2 self-start rounded-full border-2 border-outline bg-raised px-4 font-bold"
      >
        <Spark className="h-4.5 w-4.5 text-orange" />
        {t("suggestion.title")}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4.5 w-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
    );
  }

  return (
    <section
      ref={card}
      data-testid="suggestion"
      aria-live="polite"
      className="flex origin-bottom animate-pop-in flex-col gap-3 rounded-card bg-surface p-4 dark:bg-tile"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-text-muted">
          <Spark className="h-4 w-4 text-orange" />
          {t("suggestion.title")}
        </h2>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={t("suggestion.close")}
          className="-m-2 flex h-11 w-11 items-center justify-center rounded-full text-text-muted hover:text-text"
        >
          <CloseIcon />
        </button>
      </div>
      {ask.isPending && (
        <p role="status" className="text-lg font-bold opacity-70">
          {t("suggestion.loading")}
        </p>
      )}
      {suggestion && !ask.isPending && (
        <p
          key={suggestion.text}
          data-testid="suggestion-text"
          lang={suggestion.language}
          className="animate-page-in font-display text-xl leading-snug font-extrabold"
        >
          {suggestion.text}
        </p>
      )}
      {suggestion?.keywords?.length > 0 && !ask.isPending && (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {suggestion.keywords.map((item, index) => {
            const shown = keyword === index;
            return (
              <li key={item.word}>
                <button
                  type="button"
                  aria-expanded={shown}
                  data-testid="suggestion-keyword"
                  onClick={() => setKeyword(shown ? null : index)}
                  className={`min-h-9 rounded-full border-2 px-3 text-sm font-bold ${
                    shown ? "border-ink bg-mustard text-ink" : "border-outline"
                  }`}
                >
                  <span lang={suggestion.language}>{item.word}</span>
                  {shown && <span className="font-medium"> · {item.translation}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {errorKey && (
        <p role="alert" className="text-sm text-danger">
          {t(errorKey)}
        </p>
      )}
      {none && me?.plan !== "plus" && <p className="text-sm">{t("suggestion.plusHint")}</p>}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={!suggestion || ask.isPending}
          onClick={() => {
            onUse(suggestion.text);
            setOpen(false);
          }}
          aria-label={t("suggestion.useLabel")}
          className="tm-btn min-h-12 rounded-2xl bg-orange px-3 text-base text-ink disabled:opacity-50"
        >
          {t("suggestion.use")}
        </button>
        <AnotherButton
          none={none}
          pending={ask.isPending}
          remaining={remaining}
          onClick={() => ask.mutate()}
        />
      </div>
    </section>
  );
}
