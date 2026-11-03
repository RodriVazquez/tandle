import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { api } from "../../lib/api.js";

// Traducciones de los mensajes del chat (mensaje entero, con Haiku y el contexto de la charla).
// Cada mensaje se traduce recién cuando se pide y una sola vez: después sólo se muestra u oculta.
// Estado por mensaje: { open, status: "loading" | "done" | "error", translation, error }.
export function useTranslations(sessionId) {
  const queryClient = useQueryClient();
  const [items, setItems] = useState({});
  const pending = useRef(new Set());

  const fetchOne = useCallback(
    async (message) => {
      if (pending.current.has(message.id)) {
        return;
      }
      pending.current.add(message.id);
      setItems((all) => ({ ...all, [message.id]: { open: true, status: "loading" } }));
      try {
        const data = await api.post("/api/ai/translations", {
          sessionId,
          messageId: message.id,
        });
        setItems((all) => ({
          ...all,
          [message.id]: { ...all[message.id], status: "done", translation: data.translation },
        }));
        queryClient.invalidateQueries({ queryKey: ["ai", "status"] });
      } catch (error) {
        setItems((all) => ({
          ...all,
          [message.id]: { ...all[message.id], status: "error", error },
        }));
      } finally {
        pending.current.delete(message.id);
      }
    },
    [sessionId, queryClient],
  );

  // Botón del mensaje: la primera vez traduce; después muestra u oculta (un error se reintenta).
  function toggle(message) {
    const item = items[message.id];
    if (!item || (item.status === "error" && !item.open)) {
      fetchOne(message);
      return;
    }
    if (item.status === "error") {
      setItems((all) => ({ ...all, [message.id]: { ...item, open: false } }));
      return;
    }
    setItems((all) => ({ ...all, [message.id]: { ...item, open: !item.open } }));
  }

  // Tocar en otra parte de la pantalla oculta las traducciones abiertas (quedan guardadas).
  const closeAll = useCallback(() => {
    setItems((all) => {
      if (!Object.values(all).some((item) => item.open)) {
        return all;
      }
      return Object.fromEntries(
        Object.entries(all).map(([id, item]) => [id, { ...item, open: false }]),
      );
    });
  }, []);

  return { toggle, closeAll, stateOf: (message) => items[message.id] ?? null };
}
