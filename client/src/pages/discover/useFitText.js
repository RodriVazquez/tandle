import { useLayoutEffect, useRef } from "react";

// Tamaño de letra más grande (entre `min` y `max` px) con el que el texto entra entero en su caja.
// Se vuelve a medir si la caja cambia de tamaño o cambia el texto (`deps`). Devuelve las referencias
// para la caja y el texto.
export function useFitText({ min = 14, max = 36, enabled = true, deps = [] } = {}) {
  const box = useRef(null);
  const text = useRef(null);
  useLayoutEffect(() => {
    if (!enabled || !box.current || !text.current) {
      return undefined;
    }
    const measure = () => {
      const node = text.current;
      const container = box.current;
      if (!node || !container) {
        return;
      }
      // Búsqueda binaria del tamaño más grande que entra.
      let low = min;
      let high = max;
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        node.style.fontSize = `${mid}px`;
        if (container.scrollHeight <= container.clientHeight) {
          low = mid;
        } else {
          high = mid - 1;
        }
      }
      node.style.fontSize = `${low}px`;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box.current);
    let alive = true;
    document.fonts?.ready.then(() => alive && measure());
    const node = text.current;
    return () => {
      alive = false;
      observer.disconnect();
      // Sin ajuste (por ejemplo, al pasar a una pantalla más chica) vuelve al tamaño de su clase.
      node.style.fontSize = "";
    };
  }, [enabled, min, max, ...deps]);
  return { box, text };
}
