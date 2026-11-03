import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { showMatch } from "../../components/MatchModal.jsx";
import { api } from "../../lib/api.js";

// Estado y ayudantes de Descubrir: decidir (like/pass), filtros del front y atajos de teclado.

export const DISCOVER_KEY = ["discover"];

// Like y pass optimistas: la tarjeta sale al instante y vuelve si el servidor falla.
export function useDecision(kind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (candidate) => api.post(`/api/discover/${candidate.id}/${kind}`),
    onMutate: async (candidate) => {
      await queryClient.cancelQueries({ queryKey: DISCOVER_KEY });
      const previous = queryClient.getQueryData(DISCOVER_KEY);
      queryClient.setQueryData(DISCOVER_KEY, (list = []) =>
        list.filter((item) => item.id !== candidate.id),
      );
      return { previous };
    },
    onError: (_error, _candidate, context) => {
      queryClient.setQueryData(DISCOVER_KEY, context?.previous);
    },
    onSuccess: (data, candidate) => {
      if (data?.matched) {
        showMatch(data.matchId, candidate);
        queryClient.invalidateQueries({ queryKey: ["friends"] });
      }
    },
  });
}

export const NO_FILTERS = { levels: [], interests: [] };

// Filtros sólo del front: nivel e intereses en común. Vacío = todos.
export function matchesFilters(candidate, filters) {
  const levelOk = filters.levels.length === 0 || filters.levels.includes(candidate.level);
  const interestOk =
    filters.interests.length === 0 ||
    filters.interests.some((id) => candidate.sharedInterestIds.includes(id));
  return levelOk && interestOk;
}

// Atajos de teclado: ← pasa y → quiere practicar. No actúan mientras se escribe en un campo ni con
// un diálogo abierto (por ejemplo, el de match).
export function useDecisionKeys(onPass, onLike) {
  useEffect(() => {
    function onKeyDown(event) {
      const target = event.target;
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        target.closest?.("input, textarea, select, [contenteditable]") ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }
      if (event.key === "ArrowLeft") {
        onPass?.();
      } else if (event.key === "ArrowRight") {
        onLike?.();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onPass, onLike]);
}
