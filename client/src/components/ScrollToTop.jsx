import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router";

// Al entrar a otra pantalla (con un link o un navigate), arranca desde arriba de todo, también si
// se vuelve a tocar el link de la página en la que ya estás. Con "atrás"/"adelante" del navegador
// (POP) no hace nada, así se conserva dónde estabas. Los links a un ancla (#algo) tampoco.
export default function ScrollToTop() {
  const location = useLocation();
  const navigationType = useNavigationType();
  // biome-ignore lint/correctness/useExhaustiveDependencies: corre en cada navegación (location.key).
  useLayoutEffect(() => {
    if (navigationType === "POP" || location.hash) {
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.key]);
  return null;
}
