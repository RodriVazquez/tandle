import { useEffect, useRef } from "react";

// Aparición al hacer scroll: cada `.tm-scroll-in` dentro del contenedor recibe `data-visible` al
// entrar en pantalla (una sola vez). Sin IntersectionObserver se muestran todos de entrada.
export default function useScrollIn() {
  const ref = useRef(null);
  useEffect(() => {
    const items = ref.current?.querySelectorAll(".tm-scroll-in") ?? [];
    if (!("IntersectionObserver" in window)) {
      for (const el of items) el.dataset.visible = "";
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.dataset.visible = "";
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15 },
    );
    for (const el of items) io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}
