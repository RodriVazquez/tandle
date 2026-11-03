import { useSyncExternalStore } from "react";

// "Reducir animaciones" (Perfil → Preferencias). Se guarda en el navegador (el servidor no tiene ese
// dato) y se aplica con data-reduce-motion="true" en <html>: styles.css apaga animaciones y
// transiciones, igual que con el "reducir movimiento" del sistema.
const STORAGE_KEY = "tandem.reduceMotion";
const listeners = new Set();

function stored() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function apply(reduce) {
  if (reduce) {
    document.documentElement.setAttribute("data-reduce-motion", "true");
  } else {
    document.documentElement.removeAttribute("data-reduce-motion");
  }
}

// Al arrancar la app (lo llama startTheme).
export function startMotion() {
  apply(stored());
}

export function setReduceMotion(reduce) {
  try {
    window.localStorage.setItem(STORAGE_KEY, reduce ? "true" : "false");
  } catch {
    // Modo privado: vale sólo para esta pestaña.
  }
  apply(reduce);
  for (const listener of listeners) {
    listener();
  }
}

export function useReduceMotion() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => document.documentElement.getAttribute("data-reduce-motion") === "true",
    () => false,
  );
}
