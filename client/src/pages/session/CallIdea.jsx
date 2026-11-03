import { useEffect } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { useMe } from "../../lib/api.js";
import { AnotherButton, CloseIcon, Spark } from "./SuggestionParts.jsx";
import { useSuggestions } from "./useSuggestions.js";

// Sugerencia durante la videollamada: sólo para leerla en voz alta, no va al campo del chat. Cada
// pregunta que llega se anota (`onShown`) y se guarda en el chat al cortar. Mismo cupo y mismo botón
// "Otra sugerencia" que la tarjeta del chat. Al abrirse por primera vez pide una pregunta.
export default function CallIdea({ sessionId, cardRef, onClose, onShown }) {
  const { t } = useI18n();
  const { data: me } = useMe();
  const { ask, remaining, none, errorKey } = useSuggestions(sessionId, (suggestion) =>
    onShown(suggestion.text),
  );
  const suggestion = ask.data?.suggestion;

  // biome-ignore lint/correctness/useExhaustiveDependencies: se pide una sola vez, al abrir.
  useEffect(() => {
    if (!none && remaining !== undefined && !ask.data && !ask.isPending) {
      ask.mutate();
    }
  }, [remaining === undefined]);

  return (
    <section
      ref={cardRef}
      data-testid="call-suggestion"
      aria-live="polite"
      className="flex origin-bottom animate-pop-in flex-col gap-3 rounded-card bg-ink p-5 text-cream shadow-lift"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-cream/75">
          <Spark className="h-4 w-4 text-orange" />
          {t("call.idea")}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("suggestion.close")}
          className="-m-2 flex h-11 w-11 items-center justify-center rounded-full text-cream/80 transition-transform duration-150 ease-out hover:text-cream active:scale-90"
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
          data-testid="call-suggestion-text"
          lang={suggestion.language}
          className="animate-page-in font-display text-2xl leading-snug font-extrabold"
        >
          {suggestion.text}
        </p>
      )}
      {errorKey && (
        <p role="alert" className="text-sm font-semibold text-orange">
          {t(errorKey)}
        </p>
      )}
      {none && me?.plan !== "plus" && <p className="text-sm">{t("suggestion.plusHint")}</p>}
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-sm leading-snug text-cream/70">{t("call.ideaSaved")}</p>
        <AnotherButton
          none={none}
          pending={ask.isPending}
          remaining={remaining}
          onClick={() => ask.mutate()}
          onDark
          className={`shrink-0 ${none ? "max-w-36" : ""}`}
        />
      </div>
    </section>
  );
}
