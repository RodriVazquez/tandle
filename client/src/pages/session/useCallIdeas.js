import { useCallback, useEffect, useRef } from "react";

// Sugerencias vistas durante la videollamada: se anotan mientras dura y, al terminar, se mandan al
// chat (una por mensaje, en orden y sin repetir). Vive en la página de la sesión, junto a la
// llamada, así no se pierden si la pantalla cambia entre celular y escritorio a mitad de la llamada.
export function useCallIdeas(call, send) {
  const ideas = useRef([]);
  const wasInCall = useRef(false);
  const inCall = call.status === "connecting" || call.status === "active";

  useEffect(() => {
    if (inCall) {
      wasInCall.current = true;
      return;
    }
    if (!wasInCall.current) {
      return;
    }
    wasInCall.current = false;
    const texts = ideas.current.splice(0);
    (async () => {
      for (const text of texts) {
        await send(text);
      }
    })();
  }, [inCall, send]);

  return useCallback((text) => {
    if (!ideas.current.includes(text)) {
      ideas.current.push(text);
    }
  }, []);
}
