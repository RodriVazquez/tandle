import { useQuery } from "@tanstack/react-query";
import { useState, useSyncExternalStore } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { emitWithAck, socket } from "../../lib/socket.js";

// Última sugerencia por sesión, guardada a nivel de módulo: la primera llega junto con
// session:started, antes de que la pantalla de la sesión termine de montarse. Este módulo se carga
// al arrancar la app (el registro de páginas importa todo pages/), así que la escucha ya existe.
const latest = new Map();
const listeners = new Set();

function publish() {
  for (const listener of listeners) {
    listener();
  }
}

socket.on("session:suggestion", (payload) => {
  latest.set(payload.sessionId, payload);
  publish();
});
// Al cambiar de fase cambia el helper: la tarjeta se limpia hasta la nueva sugerencia.
socket.on("session:phase", () => {
  latest.clear();
  publish();
});

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const COPIED_MS = 2000;

const COPY_ICON = ["M9 9h10v10H9z", "M5 15V5h10"];
const SEND_ICON = ["M21 3 10 14", "M21 3l-7 18-4-7-7-4z"];

function Icon({ paths }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4.5 w-4.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

// Sólo la ve el nativo del idioma activo (`isHelper`, que sale de helperId de la sesión).
// Copiar lleva la pregunta al portapapeles; Enviar la manda al chat con `onSend` (el mismo envío
// que el campo de texto).
export default function SuggestionCard({ sessionId, isHelper, onSend }) {
  const { t, lang } = useI18n();
  const suggestion = useSyncExternalStore(subscribe, () => latest.get(sessionId) ?? null);
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });
  const [asking, setAsking] = useState(false);
  const [errorKey, setErrorKey] = useState(null);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);

  if (!isHelper) {
    return null;
  }

  async function askForAnother() {
    setAsking(true);
    const ack = await emitWithAck("session:suggest", { sessionId });
    setAsking(false);
    setErrorKey(ack?.ok ? null : "suggestion.error");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(suggestion.question.text);
      setCopied(true);
      setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      setErrorKey("suggestion.copyError");
    }
  }

  async function sendToChat() {
    setSending(true);
    const ack = await onSend(suggestion.question.text);
    setSending(false);
    setErrorKey(ack?.ok ? null : `session.errors.${ack?.error?.code ?? "INTERNAL"}`);
  }

  const interest = catalog.data?.interests.find(
    (item) => item.key === suggestion?.question.interestKey,
  );

  return (
    <section
      data-testid="suggestion"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-tile bg-surface p-4 md:bg-raised md:p-5 md:shadow-soft"
    >
      <h2 className="text-sm font-semibold text-primary">{t("suggestion.title")}</h2>
      {suggestion ? (
        <>
          <p data-testid="suggestion-text" className="text-lg">
            {suggestion.question.text}
          </p>
          {interest && (
            <p className="text-sm text-text-muted">
              <span aria-hidden="true">{interest.emoji}</span>{" "}
              {lang === "en" ? interest.nameEn : interest.nameEs}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={copy}
              aria-label={t("suggestion.copyLabel")}
              className="tm-btn min-h-11 gap-2 rounded-2xl border-2 border-outline px-3 text-base"
            >
              <Icon paths={COPY_ICON} />
              <span aria-hidden="true">
                {copied ? t("suggestion.copied") : t("suggestion.copy")}
              </span>
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={sendToChat}
              aria-label={t("suggestion.sendLabel")}
              className="tm-btn min-h-11 gap-2 rounded-2xl bg-accent px-3 text-base text-on-accent"
            >
              <Icon paths={SEND_ICON} />
              <span aria-hidden="true">{t("suggestion.send")}</span>
            </button>
          </div>
          <p role="status" className="sr-only">
            {copied ? t("suggestion.copied") : ""}
          </p>
        </>
      ) : (
        <p className="text-text-muted">{t("suggestion.waiting")}</p>
      )}
      {errorKey && (
        <p role="alert" className="text-sm text-danger">
          {t(errorKey)}
        </p>
      )}
      <button
        type="button"
        disabled={asking}
        onClick={askForAnother}
        className="tm-btn self-start border border-primary text-primary"
      >
        {t("suggestion.ask")}
      </button>
    </section>
  );
}
