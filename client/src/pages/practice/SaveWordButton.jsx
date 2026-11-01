import { useI18n } from "../../i18n/index.jsx";

// Marcador para guardar la palabra de la tarjeta en "Vocabulario guardado". Aparece recién con la
// respuesta a la vista; relleno cuando ya está guardada (tocarlo de nuevo la quita).
export default function SaveWordButton({ saved, visible, onToggle }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      aria-pressed={saved}
      tabIndex={visible ? 0 : -1}
      onClick={onToggle}
      className={`tm-press relative inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-extrabold transition-all duration-300 ease-out ${
        saved ? "bg-ink text-cream" : "border-2 border-ink text-ink"
      } ${visible ? "visible opacity-100" : "invisible opacity-0"}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-4.5 w-4.5"
        fill={saved ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6.5 4h11a1 1 0 0 1 1 1v15l-6.5-4-6.5 4V5a1 1 0 0 1 1-1Z" />
      </svg>
      {saved ? t("flashcards.saved") : t("flashcards.save")}
    </button>
  );
}
