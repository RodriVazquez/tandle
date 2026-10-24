import { useEffect, useRef } from "react";

function focusableIn(node) {
  return [...node.querySelectorAll("a[href], button:not([disabled])")];
}

// Foco de un diálogo modal: entra al primer control al abrirse, vuelve a donde estaba al cerrarse,
// Tab y Shift+Tab dan la vuelta adentro y Escape llama `onEscape`.
export function useDialogFocus(onEscape) {
  const ref = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    focusableIn(ref.current)[0]?.focus();
    return () => previous?.focus?.();
  }, []);

  function onKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      onEscape();
      return;
    }
    if (event.key !== "Tab") {
      return;
    }
    const items = focusableIn(ref.current);
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return { ref, onKeyDown };
}
