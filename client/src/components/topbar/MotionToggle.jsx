import { useI18n } from "../../i18n/index.jsx";
import { setPauseAmbient, usePauseAmbient } from "../../lib/motion.js";

// Botón para detener o volver a activar las animaciones automáticas de la página (lo que flota o
// titila solo); los efectos al pasar el cursor siguen funcionando. Se guarda en el navegador
// (lib/motion.js). Con las animaciones detenidas muestra "play"; activas, "pausa".
export default function MotionToggle() {
  const { t } = useI18n();
  const reduced = usePauseAmbient();
  const label = reduced ? t("siteNav.playMotion") : t("siteNav.pauseMotion");
  return (
    <button
      type="button"
      aria-pressed={reduced}
      aria-label={label}
      title={label}
      onClick={() => setPauseAmbient(!reduced)}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border transition-colors duration-200 ease-out ${
        reduced ? "bg-primary-strong text-on-primary" : "bg-raised text-text-muted hover:text-text"
      }`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
        {reduced ? (
          <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
        ) : (
          <>
            <rect x="6" y="5" width="4" height="14" rx="1.5" />
            <rect x="14" y="5" width="4" height="14" rx="1.5" />
          </>
        )}
      </svg>
    </button>
  );
}
