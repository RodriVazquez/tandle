import { useEffect, useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { useReduceMotion } from "../../lib/motion.js";

const SHOW_AFTER = 560;

// Botón redondo con una flechita para volver al inicio. Aparece después de bajar ~560px. Va
// `sticky` al final del <main>: mientras se recorre la página queda abajo a la derecha de la
// pantalla y, al llegar al final, se detiene justo arriba del footer (no lo pisa).
export default function BackToTop() {
  const { t } = useI18n();
  const reduceMotion = useReduceMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function onScroll() {
      setVisible(window.scrollY > SHOW_AFTER);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="pointer-events-none sticky bottom-0 z-40 h-0">
      <div className="mx-auto flex max-w-350 justify-end px-4 sm:px-6">
        <button
          type="button"
          aria-label={t("landing.backToTop")}
          tabIndex={visible ? 0 : -1}
          aria-hidden={!visible}
          onClick={() =>
            window.scrollTo({ top: 0, behavior: reduceMotion ? "instant" : "smooth" })
          }
          className={`tm-press flex h-13 w-13 -translate-y-[calc(100%+20px)] items-center justify-center rounded-full bg-mustard text-ink shadow-modal transition-[opacity,scale] duration-300 ease-out ${
            visible ? "pointer-events-auto scale-100 opacity-100" : "scale-75 opacity-0"
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 19V5M6 11l6-6 6 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
