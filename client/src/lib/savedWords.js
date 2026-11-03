import { useSyncExternalStore } from "react";

// Vocabulario guardado desde las tarjetas de repaso. Por ahora vive en el navegador (localStorage,
// una lista por usuario): no hay tabla en el servidor. Para llevarlo al servidor alcanza con
// cambiar este archivo (read/write) por llamadas a la API; los componentes usan sólo el hook.
const PREFIX = "tandem.savedWords.";
const listeners = new Set();
const cache = new Map();

function keyFor(userId) {
  return `${PREFIX}${userId}`;
}

function read(userId) {
  if (!userId) {
    return [];
  }
  if (!cache.has(userId)) {
    let list = [];
    try {
      list = JSON.parse(window.localStorage.getItem(keyFor(userId)) ?? "[]");
    } catch {
      // Sin almacenamiento o dato roto: lista vacía.
    }
    cache.set(userId, Array.isArray(list) ? list : []);
  }
  return cache.get(userId);
}

function write(userId, list) {
  cache.set(userId, list);
  try {
    window.localStorage.setItem(keyFor(userId), JSON.stringify(list));
  } catch {
    // Modo privado: vale sólo mientras la pestaña esté abierta.
  }
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Palabras guardadas del usuario (la más reciente primero) y cómo guardar o quitar una.
export function useSavedWords(userId) {
  const words = useSyncExternalStore(subscribe, () => read(userId));

  function isSaved(cardId) {
    return words.some((item) => item.id === cardId);
  }

  function save(card) {
    if (!userId || isSaved(card.id)) {
      return;
    }
    const item = {
      id: card.id,
      word: card.word,
      translation: card.translation,
      language: card.language,
      savedAt: new Date().toISOString(),
    };
    write(userId, [item, ...words]);
  }

  function remove(cardId) {
    write(
      userId,
      words.filter((item) => item.id !== cardId),
    );
  }

  function toggle(card) {
    if (isSaved(card.id)) {
      remove(card.id);
    } else {
      save(card);
    }
  }

  return { words, isSaved, save, remove, toggle };
}
