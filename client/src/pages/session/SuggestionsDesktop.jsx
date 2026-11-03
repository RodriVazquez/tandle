import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { useMe } from "../../lib/api.js";
import { useSuggestions } from "./useSuggestions.js";

const COPIED_MS = 2000;

function Icon({ d, className = "h-4.5 w-4.5" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}

const COPY = "M9 9h10v10H9zM5 15V5h10";
const SEND = "M21 3 3 10.5l7 2.5 2.5 7L21 3ZM10 13l4-4";
const CHEVRON = "M6 9l6 6 6-6";

// Una pregunta de la lista: cerrada muestra sólo el texto; abierta, sus palabras clave (si hay) y
// los botones para copiarla o mandarla al chat.
function Idea({ suggestion, open, onToggle, onSend }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [keyword, setKeyword] = useState(null);
  const [errorKey, setErrorKey] = useState(null);
  const [sending, setSending] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(suggestion.text);
      setCopied(true);
      setErrorKey(null);
      setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      setErrorKey("suggestion.copyError");
    }
  }

  async function send() {
    setSending(true);
    const ack = await onSend(suggestion.text);
    setSending(false);
    setErrorKey(ack?.ok ? null : `session.errors.${ack?.error?.code ?? "INTERNAL"}`);
  }

  return (
    <li
      className={`animate-pop-in rounded-tile border transition-colors duration-200 ease-out ${open ? "border-transparent bg-surface dark:bg-tile" : "border-border"}`}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-start justify-between gap-3 px-5 py-4 text-left"
      >
        <span
          data-testid="suggestion-text"
          lang={suggestion.language}
          className={`text-lg leading-snug ${open ? "font-bold" : ""}`}
        >
          {suggestion.text}
        </span>
        <Icon
          d={CHEVRON}
          className={`mt-1 h-5 w-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="flex animate-page-in flex-col gap-3 px-5 pb-5">
          {suggestion.keywords?.length > 0 && (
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
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={copy}
              aria-label={t("suggestion.copyLabel")}
              className="tm-btn min-h-12 gap-2 rounded-2xl border-2 border-outline px-3 text-base"
            >
              <Icon d={COPY} />
              <span aria-hidden="true">
                {copied ? t("suggestion.copied") : t("suggestion.copy")}
              </span>
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={send}
              aria-label={t("suggestion.sendLabel")}
              className="tm-btn min-h-12 gap-2 rounded-2xl bg-orange px-3 text-base text-ink"
            >
              <Icon d={SEND} />
              <span aria-hidden="true">{t("suggestion.send")}</span>
            </button>
          </div>
          <p role="status" className="sr-only">
            {copied ? t("suggestion.copied") : ""}
          </p>
          {errorKey && (
            <p role="alert" className="text-sm text-danger">
              {t(errorKey)}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

// Sugerencias para la charla en escritorio: las preguntas que se pidieron en esta sesión, la más nueva
// arriba y abierta (las otras se abren tocándolas), y abajo el botón para pedir otra con lo que
// queda. En celular, la sugerencia va en una tarjeta encima del campo (SuggestionInline).
export default function SuggestionsDesktop({ sessionId, onSend }) {
  const { t } = useI18n();
  const { data: me } = useMe();
  const [ideas, setIdeas] = useState([]);
  const [openIndex, setOpenIndex] = useState(0);
  const { ask, remaining, none, errorKey } = useSuggestions(sessionId, (suggestion) => {
    // Cada pregunta recibe un id propio para la lista (el servidor no manda uno).
    setIdeas((list) => [{ ...suggestion, uid: `${Date.now()}-${list.length}` }, ...list]);
    setOpenIndex(0);
  });

  return (
    <aside
      data-testid="suggestion"
      aria-live="polite"
      className="flex min-h-0 flex-col gap-4 rounded-card border border-border bg-raised p-6 shadow-soft"
    >
      <div className="flex flex-col gap-1.5">
        <h2 className="flex items-center gap-2.5 font-display text-2xl font-extrabold">
          {/* Destello de cuatro puntas (grande) con uno chico al lado. */}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-6 w-6 text-orange"
            fill="currentColor"
          >
            <path d="M10 3c.7 4.4 2.6 6.3 7 7-4.4.7-6.3 2.6-7 7-.7-4.4-2.6-6.3-7-7 4.4-.7 6.3-2.6 7-7Z" />
            <path d="M18.5 14c.3 1.9 1.1 2.7 3 3-1.9.3-2.7 1.1-3 3-.3-1.9-1.1-2.7-3-3 1.9-.3 2.7-1.1 3-3Z" />
          </svg>
          {t("suggestion.title")}
        </h2>
        <p className="leading-snug text-text-muted">{t("suggestion.intro")}</p>
      </div>
      {ideas.length > 0 && (
        <ul className="tm-scroll m-0 flex min-h-0 list-none flex-col gap-3 p-0 pr-1">
          {ideas.map((idea, index) => (
            <Idea
              key={idea.uid}
              suggestion={idea}
              open={openIndex === index}
              onToggle={() => setOpenIndex(openIndex === index ? -1 : index)}
              onSend={onSend}
            />
          ))}
        </ul>
      )}
      <div className="mt-auto flex flex-col gap-2.5 pt-2">
        {errorKey && (
          <p role="alert" className="text-sm text-danger">
            {t(errorKey)}
          </p>
        )}
        {none && me?.plan !== "plus" && <p className="text-sm">{t("suggestion.plusHint")}</p>}
        <button
          type="button"
          disabled={ask.isPending || none}
          onClick={() => ask.mutate()}
          className="tm-btn rounded-2xl bg-mustard text-ink hover:brightness-95 disabled:opacity-50"
        >
          {ask.isPending
            ? t("suggestion.loading")
            : ideas.length > 0
              ? t("suggestion.askAnother")
              : t("suggestion.ask")}
        </button>
        {remaining !== undefined && (
          <p className="text-center text-sm font-semibold text-text-muted">
            {t("suggestion.remaining", { count: remaining })}
          </p>
        )}
      </div>
    </aside>
  );
}
