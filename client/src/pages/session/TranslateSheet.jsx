import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import { useDialogFocus } from "../../lib/useDialogFocus.js";

const MAX_WORDS = 20;
const LOCALES = { es: "es-AR", en: "en-US" };
// Bordes de palabra: se sacan signos de puntuación del principio y del final ("bank?" → "bank").
const EDGES = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

// Palabras tocables del mensaje, sin repetir (sin distinguir mayúsculas), en orden de aparición.
export function wordsOf(body) {
  const seen = new Set();
  const words = [];
  for (const raw of body.split(/\s+/)) {
    const word = raw.replace(EDGES, "");
    const key = word.toLowerCase();
    if (word && word.length <= 80 && !seen.has(key)) {
      seen.add(key);
      words.push(word);
    }
  }
  return words.slice(0, MAX_WORDS);
}

function resetTime(resetAt, lang) {
  return new Date(resetAt).toLocaleTimeString(LOCALES[lang], {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

// Hoja inferior para traducir un mensaje del chat con Haiku: una palabra o el mensaje entero, con
// el contexto de la conversación. Cada traducción que sale bien descuenta del cupo diario.
export default function TranslateSheet({ sessionId, message, onClose }) {
  const { t, lang } = useI18n();
  const titleId = useId();
  const dialog = useDialogFocus(onClose);
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const translation = useMutation({
    mutationFn: (text) =>
      api.post("/api/ai/translations", { sessionId, messageId: message.id, text }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ai", "status"] }),
  });

  // Mientras traduce no se desactivan los botones (el foco se iría de la hoja y Escape dejaría de
  // cerrarla): se ignoran los toques hasta que llegue la respuesta.
  function request(text) {
    if (!translation.isPending) {
      translation.mutate(text);
    }
  }

  const result = translation.data;
  const error = translation.error;
  let errorText = null;
  if (error?.code === "LIMIT_REACHED") {
    const time = resetTime(error.details?.resetAt, lang);
    errorText = t("translate.limit", { time });
    if (me?.plan !== "plus") {
      errorText = `${errorText} ${t("translate.plusHint")}`;
    }
  } else if (error) {
    errorText = t(
      ["AI_UNAVAILABLE", "SESSION_ENDED"].includes(error.code)
        ? `translate.errors.${error.code}`
        : "common.error",
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-scrim">
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={dialog.onKeyDown}
        data-testid="translate-sheet"
        className="flex max-h-[85dvh] w-full max-w-[480px] flex-col gap-4 overflow-y-auto rounded-t-card bg-surface p-5 pb-7 shadow-modal"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="tm-section">
            {t("translate.title")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="tm-press min-h-11 rounded-full border-2 border-outline px-4 text-sm font-bold"
          >
            {t("translate.close")}
          </button>
        </div>
        <p className="rounded-tile bg-bg px-4 py-3 text-lg leading-snug">“{message.body}”</p>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold text-text-muted">{t("translate.pick")}</p>
          <ul className="flex flex-wrap gap-2">
            {wordsOf(message.body).map((word) => (
              <li key={word}>
                <button
                  type="button"
                  aria-disabled={translation.isPending}
                  onClick={() => request(word)}
                  className="tm-press min-h-11 rounded-full border-2 border-outline px-4 font-bold"
                >
                  {word}
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            aria-disabled={translation.isPending}
            onClick={() => request(undefined)}
            className="tm-btn bg-ink text-cream"
          >
            {t("translate.whole")}
          </button>
        </div>
        {translation.isPending && (
          <p role="status" className="font-semibold">
            {t("translate.loading")}
          </p>
        )}
        {result && !translation.isPending && (
          <section
            data-testid="translation-result"
            aria-live="polite"
            className="flex flex-col gap-1.5 rounded-tile bg-mustard p-4 text-ink"
          >
            <p className="text-sm font-bold">{result.text}</p>
            <p className="font-display text-mid font-extrabold">{result.translation}</p>
            {result.note && <p className="text-sm font-medium">{result.note}</p>}
            <p className="text-sm font-bold">
              {t("translate.remaining", { count: result.usage.remainingToday })}
            </p>
          </section>
        )}
        {errorText && (
          <p role="alert" className="font-semibold text-danger">
            {errorText}
          </p>
        )}
      </div>
    </div>
  );
}
