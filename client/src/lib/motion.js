import { useSyncExternalStore } from "react";

// "Reducir animaciones" (Perfil → Preferencias). Se guarda en el navegador (el servidor no tiene ese
// dato) y se aplica con data-reduce-motion="true" en <html>: styles.css apaga animaciones y
// transiciones, igual que con el "reducir movimiento" del sistema.
const STORAGE_KEY = "tandle.reduceMotion";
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

// "Detener animaciones" (botón de la barra de las páginas públicas). Es otra cosa: frena sólo lo que
// se mueve solo (lo que flota, titila o late), pero los efectos al pasar el cursor siguen igual.
// Se aplica con data-pause-ambient="true" en <html> (ver styles.css).
const PAUSE_KEY = "tandle.pauseAmbient";
const pauseListeners = new Set();

function storedPause() {
  try {
    return window.localStorage.getItem(PAUSE_KEY) === "true";
  } catch {
    return false;
  }
}

function applyPause(pause) {
  if (pause) {
    document.documentElement.setAttribute("data-pause-ambient", "true");
  } else {
    document.documentElement.removeAttribute("data-pause-ambient");
  }
}

export function setPauseAmbient(pause) {
  try {
    window.localStorage.setItem(PAUSE_KEY, pause ? "true" : "false");
  } catch {
    // Modo privado: vale sólo para esta pestaña.
  }
  applyPause(pause);
  for (const listener of pauseListeners) {
    listener();
  }
}

export function usePauseAmbient() {
  return useSyncExternalStore(
    (listener) => {
      pauseListeners.add(listener);
      return () => pauseListeners.delete(listener);
    },
    () => document.documentElement.getAttribute("data-pause-ambient") === "true",
    () => false,
  );
}

// Al arrancar la app (lo llama startTheme).
export function startMotion() {
  apply(stored());
  applyPause(storedPause());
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
