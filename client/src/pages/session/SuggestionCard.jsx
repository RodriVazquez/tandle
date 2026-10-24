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

// Sólo la ve el nativo del idioma activo (`isHelper`, que sale de helperId de la sesión).
export default function SuggestionCard({ sessionId, isHelper }) {
  const { t, lang } = useI18n();
  const suggestion = useSyncExternalStore(subscribe, () => latest.get(sessionId) ?? null);
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });
  const [asking, setAsking] = useState(false);
  const [errorKey, setErrorKey] = useState(null);

  if (!isHelper) {
    return null;
  }

  async function askForAnother() {
    setAsking(true);
    const ack = await emitWithAck("session:suggest", { sessionId });
    setAsking(false);
    setErrorKey(ack?.ok ? null : "suggestion.error");
  }

  const interest = catalog.data?.interests.find(
    (item) => item.key === suggestion?.question.interestKey,
  );

  return (
    <section
      data-testid="suggestion"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-card border border-primary bg-surface p-4"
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
        className="min-h-11 self-start rounded-full border border-primary px-5 font-semibold text-primary disabled:opacity-50"
      >
        {t("suggestion.ask")}
      </button>
    </section>
  );
}
