import { useEffect, useMemo, useState } from "react";

// Tiempos del efecto máquina de escribir (ms).
const TYPE_MS = 65;
const HOLD_MS = 1500;
const DELETE_MS = 30;
const NEXT_MS = 350;
const REDUCED_MOTION_MS = 2800;

// Separa en caracteres "visibles" para que un emoji (⛈️ son dos códigos) no quede a medias.
function splitGraphemes(text) {
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    return Array.from(segmenter.segment(text), (part) => part.segment);
  }
  return Array.from(text);
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

// Escribe cada texto letra por letra, lo deja un momento, lo borra y pasa al siguiente. Sólo corre
// mientras `active`. Con "reducir movimiento" muestra cada texto entero y rota sin animar.
export default function useTypewriter(texts, active) {
  const [state, setState] = useState({ index: 0, count: 0, phase: "typing" });
  const chars = useMemo(() => splitGraphemes(texts[state.index]), [texts, state.index]);

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const total = chars.length;
    const nextText = { index: (state.index + 1) % texts.length, count: 0, phase: "typing" };
    let delay;
    let next;
    if (prefersReducedMotion()) {
      delay = REDUCED_MOTION_MS;
      next = { ...nextText, count: Number.POSITIVE_INFINITY };
    } else if (state.phase === "typing") {
      delay = state.count < total ? TYPE_MS : HOLD_MS;
      next =
        state.count < total
          ? { ...state, count: state.count + 1 }
          : { ...state, phase: "deleting" };
    } else {
      delay = state.count > 0 ? DELETE_MS : NEXT_MS;
      next = state.count > 0 ? { ...state, count: state.count - 1 } : nextText;
    }
    const id = window.setTimeout(() => setState(next), delay);
    return () => window.clearTimeout(id);
  }, [active, state, chars, texts.length]);

  return { index: state.index, shown: chars.slice(0, state.count).join("") };
}
