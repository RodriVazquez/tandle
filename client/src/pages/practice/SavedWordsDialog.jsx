import { useI18n } from "../../i18n/index.jsx";
import { useDialogFocus } from "../../lib/useDialogFocus.js";

const TRASH = [
  "M4 7h16",
  "M9.5 7V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v2",
  "M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12",
  "M10 11v6M14 11v6",
];

// Todo el vocabulario guardado, en una ventana que se puede scrollear, con un tachito por palabra
// para quitarla. Se cierra con Escape, tocando afuera o "Cerrar".
export default function SavedWordsDialog({ words, onRemove, onClose }) {
  const { t } = useI18n();
  const dialog = useDialogFocus(onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-5">
      <button
        type="button"
        tabIndex={-1}
        aria-label={t("practice.vocabClose")}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-scrim"
      />
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="saved-words-title"
        onKeyDown={dialog.onKeyDown}
        className="relative flex max-h-[min(36rem,calc(100dvh-2.5rem))] w-full max-w-md animate-page-in flex-col gap-4 rounded-card bg-raised p-6 text-text shadow-modal"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="saved-words-title" className="font-display text-2xl font-extrabold">
            {t("practice.vocabTitle")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-full px-3 text-sm font-bold text-text-muted transition-colors hover:text-text"
          >
            {t("practice.vocabClose")}
          </button>
        </div>
        <ul className="m-0 -mx-2 flex min-h-0 list-none flex-col overflow-y-auto p-0 px-2">
          {words.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 border-t border-border py-2"
            >
              <span className="flex min-w-0 flex-1 items-baseline justify-between gap-4">
                <span lang={item.language} className="font-display text-lg font-extrabold">
                  {item.word}
                </span>
                <span className="truncate text-right text-text-muted">{item.translation}</span>
              </span>
              <button
                type="button"
                aria-label={t("practice.vocabRemove", { word: item.word })}
                onClick={(event) => {
                  // Al desaparecer el botón, el foco pasa al tachito de la palabra siguiente (o a
                  // "Cerrar"), así sigue adentro de la ventana y Escape la sigue cerrando.
                  const row = event.currentTarget.closest("li");
                  const next = row?.nextElementSibling ?? row?.previousElementSibling;
                  const target =
                    next?.querySelector("button") ?? dialog.ref.current?.querySelector("button");
                  onRemove(item);
                  requestAnimationFrame(() => target?.focus());
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors duration-200 ease-out hover:bg-surface hover:text-danger"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {TRASH.map((d) => (
                    <path key={d} d={d} />
                  ))}
                </svg>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
