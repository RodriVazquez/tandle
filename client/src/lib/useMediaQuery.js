import { useSyncExternalStore } from "react";

// true mientras la consulta de medios se cumple (por ejemplo "(min-width: 1024px)"); se actualiza
// al cambiar el tamaño de la ventana. Sirve cuando una pantalla arma otra estructura en escritorio
// (no sólo otras clases), así cada elemento existe una sola vez.
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
