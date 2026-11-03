import { useI18n } from "../../i18n/index.jsx";

// Piezas de la sugerencia que comparten la tarjeta del chat (celular) y la de la videollamada.

// `full`: una sola estrella, un poco más llena en el centro que la de dos (los botones de la estrellita en el chat y en la llamada).
export function Spark({ className, full = false }) {
  if (full) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor">
        <path d="M12 2.5c.85 5.3 3.05 7.6 8.5 9.5-5.45 1.9-7.65 4.2-8.5 9.5-.85-5.3-3.05-7.6-8.5-9.5 5.45-1.9 7.65-4.2 8.5-9.5Z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M10 3c.7 4.4 2.6 6.3 7 7-4.4.7-6.3 2.6-7 7-.7-4.4-2.6-6.3-7-7 4.4-.7 6.3-2.6 7-7Z" />
      <path d="M18.5 14c.3 1.9 1.1 2.7 3 3-1.9.3-2.7 1.1-3 3-.3-1.9-1.1-2.7-3-3 1.9-.3 2.7-1.1 3-3Z" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

// "Otra sugerencia" en mostaza y debajo, chico, cuántas quedan. Sin cupo se apaga: borde punteado y
// "No quedan sugerencias". `onDark`: sobre la tarjeta oscura de la videollamada. `className`: tamaño
// y lugar según dónde se use.
export function AnotherButton({
  none,
  pending,
  remaining,
  onClick,
  onDark = false,
  className = "",
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      disabled={none || pending}
      onClick={onClick}
      className={`tm-btn min-h-12 rounded-2xl border-2 px-3 ${
        none
          ? `border-dashed text-sm leading-tight disabled:opacity-100 ${
              onDark ? "border-cream/40 text-cream/70" : "border-text-muted/60 text-text-muted"
            }`
          : "border-mustard bg-mustard text-base whitespace-nowrap text-ink"
      } disabled:cursor-not-allowed disabled:shadow-none ${className}`}
    >
      {none ? (
        t("suggestion.none")
      ) : (
        <span className="flex flex-col items-center leading-tight">
          <span>{t("suggestion.another")}</span>
          {remaining !== undefined && (
            <span className="text-xs font-semibold text-ink/70">
              {remaining === 1
                ? t("suggestion.leftOne")
                : t("suggestion.leftMany", { count: remaining })}
            </span>
          )}
        </span>
      )}
    </button>
  );
}
