import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../../lib/api.js";

const PREFIX = "tandle.suggestionsShown.";

function readShown(sessionId) {
  try {
    return Number(window.sessionStorage.getItem(`${PREFIX}${sessionId}`)) || 0;
  } catch {
    return 0;
  }
}

// Sugerencias de la sesión: el cupo del servidor y cuántas preguntas se mostraron. Cada pregunta
// cuenta, venga de la IA o del banco: así el plan free tiene 1 por sesión y Plus 3, aunque el
// servidor no descuente las del banco (sin IA o con el tope diario alcanzado). El conteo se guarda
// en la pestaña, así una recarga no regala sugerencias.
export function useSuggestions(sessionId, onReceived) {
  const queryClient = useQueryClient();
  const statusKey = ["ai", "suggestions", sessionId];
  const status = useQuery({
    queryKey: statusKey,
    queryFn: () => api.get(`/api/ai/suggestions?sessionId=${sessionId}`),
  });
  const [shown, setShown] = useState(() => readShown(sessionId));
  const ask = useMutation({
    mutationFn: () => api.post("/api/ai/suggestions", { sessionId }),
    onSuccess: (data) => {
      queryClient.setQueryData(statusKey, { usage: data.usage });
      const next = readShown(sessionId) + 1;
      try {
        window.sessionStorage.setItem(`${PREFIX}${sessionId}`, String(next));
      } catch {
        // Sin almacenamiento: el conteo vale mientras la pantalla esté abierta.
      }
      setShown(next);
      onReceived?.(data.suggestion);
    },
  });

  const usage = status.data?.usage;
  // El conteo guardado también suma lo que pidió otra parte de la pantalla (la tarjeta del chat y la
  // de la videollamada piden por separado).
  const shownNow = Math.max(shown, readShown(sessionId));
  const remaining = usage
    ? Math.max(0, Math.min(usage.remaining, usage.limit - shownNow))
    : undefined;
  let errorKey = null;
  if (ask.error?.code === "LIMIT_REACHED") {
    errorKey = "suggestion.limit";
  } else if (ask.error?.code === "SESSION_ENDED") {
    errorKey = "suggestion.ended";
  } else if (ask.error) {
    errorKey = "common.error";
  }
  return { ask, remaining, none: remaining === 0, errorKey };
}
