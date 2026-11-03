import { useI18n } from "../../i18n/index.jsx";
import { setReduceMotion, useReduceMotion } from "../../lib/motion.js";

// "Reducir animaciones": interruptor chico dentro de un marco como el del selector de idioma. `plain`:
// colores de la página (escritorio); si no, los de la tarjeta celeste (celular).
export default function MotionSwitch({ plain = false }) {
  const { t } = useI18n();
  const reduce = useReduceMotion();
  return (
    <div className={`mt-1.5 flex flex-col gap-2 ${plain ? "short:mt-0" : ""}`}>
      <span id="profile-motion-label" className="text-sm font-bold text-text-muted">
        {t("profile.motion.label")}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={reduce}
        aria-labelledby="profile-motion-label profile-motion-reduce"
        onClick={() => setReduceMotion(!reduce)}
        className={`flex min-h-13 items-center justify-between gap-3 rounded-input border-2 px-4 text-left ${
          plain ? "border-border short:min-h-11" : "border-outline"
        }`}
      >
        <span id="profile-motion-reduce" className="font-semibold">
          {t("profile.motion.reduce")}
        </span>
        <span
          aria-hidden="true"
          className={`flex h-7 w-12 shrink-0 items-center rounded-full border-2 p-0.5 transition-colors duration-300 ease-smooth ${
            reduce ? "border-terracotta bg-terracotta" : "border-outline"
          }`}
        >
          <span
            className={`h-5 w-5 rounded-full transition-transform duration-300 ease-smooth ${
              reduce ? "translate-x-5 bg-cream" : "translate-x-0 bg-outline"
            }`}
          />
        </span>
      </button>
    </div>
  );
}
