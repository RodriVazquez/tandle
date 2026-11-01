import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";

// Pregunta para seguir la charla, a pedido: cualquiera de los dos la pide y la ve sólo quien la
// pidió. Haiku la arma con lo que vienen hablando, en el idioma activo, con palabras clave tocables
// que muestran su traducción. Free tiene 1 por sesión y Plus 3; sin IA llega una del banco y no
// descuenta.
export default function SuggestionCard({ sessionId }) {
  const { t } = useI18n();
  const { data: me } = useMe();
  const queryClient = useQueryClient();
  const statusKey = ["ai", "suggestions", sessionId];
  const status = useQuery({
    queryKey: statusKey,
    queryFn: () => api.get(`/api/ai/suggestions?sessionId=${sessionId}`),
  });
  // Índice de la palabra clave con la traducción a la vista (una a la vez).
  const [openKeyword, setOpenKeyword] = useState(null);
  const ask = useMutation({
    mutationFn: () => api.post("/api/ai/suggestions", { sessionId }),
    onSuccess: (data) => {
      queryClient.setQueryData(statusKey, { usage: data.usage });
      setOpenKeyword(null);
    },
  });

  const usage = status.data?.usage;
  const suggestion = ask.data?.suggestion;
  const used = usage?.remaining === 0;
  let errorKey = null;
  if (ask.error?.code === "LIMIT_REACHED") {
    errorKey = "suggestion.limit";
  } else if (ask.error?.code === "SESSION_ENDED") {
    errorKey = "suggestion.ended";
  } else if (ask.error) {
    errorKey = "common.error";
  }

  return (
    <section
      data-testid="suggestion"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-tile bg-surface p-4"
    >
      <h2 className="text-sm font-semibold text-primary">{t("suggestion.title")}</h2>
      {suggestion ? (
        <p data-testid="suggestion-text" lang={suggestion.language} className="text-lg">
          {suggestion.text}
        </p>
      ) : (
        <p className="text-text-muted">{t("suggestion.empty")}</p>
      )}
      {suggestion?.keywords.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold text-text-muted">{t("suggestion.keywords")}</p>
          <ul className="flex flex-wrap gap-2">
            {suggestion.keywords.map((keyword, index) => {
              const open = openKeyword === index;
              return (
                <li key={keyword.word}>
                  <button
                    type="button"
                    aria-expanded={open}
                    data-testid="suggestion-keyword"
                    onClick={() => setOpenKeyword(open ? null : index)}
                    className={`tm-press min-h-11 rounded-full border-2 px-4 font-bold ${
                      open ? "border-ink bg-mustard text-ink" : "border-outline"
                    }`}
                  >
                    <span lang={suggestion.language}>{keyword.word}</span>
                    {open && <span className="font-medium"> · {keyword.translation}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {errorKey && (
        <p role="alert" className="text-sm text-danger">
          {t(errorKey)}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={ask.isPending || used}
          onClick={() => ask.mutate()}
          className="tm-btn self-start border border-primary text-primary"
        >
          {ask.isPending ? t("suggestion.loading") : t("suggestion.ask")}
        </button>
        {usage && (
          <span className="text-sm font-semibold text-text-muted">
            {t("suggestion.remaining", { count: usage.remaining })}
          </span>
        )}
      </div>
      {used && me?.plan !== "plus" && <p className="text-sm">{t("suggestion.plusHint")}</p>}
    </section>
  );
}
