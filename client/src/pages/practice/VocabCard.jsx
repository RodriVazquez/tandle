import { useState } from "react";
import { Link } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { useMe } from "../../lib/api.js";
import { useSavedWords } from "../../lib/savedWords.js";
import SavedWordsDialog from "./SavedWordsDialog.jsx";

const SHOWN = 3;

const BOOKMARK = "M6.5 4h11a1 1 0 0 1 1 1v15l-6.5-4-6.5 4V5a1 1 0 0 1 1-1Z";

// Vocabulario guardado: las palabras que la persona guardó desde las tarjetas (las 3 más recientes)
// y "Ver todo" para la lista completa. Sin palabras guardadas, explica cómo guardarlas: nunca muestra
// las tarjetas del día, para no adelantarlas.
export default function VocabCard() {
  const { t } = useI18n();
  const me = useMe().data;
  const { words: all, remove } = useSavedWords(me?.id);
  const [open, setOpen] = useState(false);
  // Sólo las del idioma que practica ahora (si cambia de idioma, las otras quedan guardadas).
  const words = all.filter((item) => item.language === me?.learningLanguage);

  return (
    <section className="flex h-full flex-col gap-3 rounded-tile bg-raised p-5 shadow-soft">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-extrabold">{t("practice.vocabTitle")}</h2>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5 text-text-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        >
          <path d={BOOKMARK} />
        </svg>
      </div>
      {words.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm font-semibold text-text-muted">{t("practice.vocabEmpty")}</p>
          <Link
            to="/practicar/tarjetas"
            className="inline-flex min-h-11 items-center rounded-full border-2 border-outline px-4 text-sm font-extrabold transition-colors duration-200 ease-out hover:bg-surface"
          >
            {t("practice.vocabGo")}
          </Link>
        </div>
      ) : (
        <>
          <ul className="m-0 flex list-none flex-col p-0">
            {words.slice(0, SHOWN).map((item) => (
              <li
                key={item.id}
                className="flex items-baseline justify-between gap-4 border-t border-border py-2.5"
              >
                <span lang={item.language} className="font-display text-lg font-extrabold">
                  {item.word}
                </span>
                <span className="truncate text-right text-text-muted">{item.translation}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex min-h-11 items-center self-start rounded-full border-2 border-outline px-4 text-sm font-extrabold transition-colors duration-200 ease-out hover:bg-surface"
          >
            {t("practice.vocabSeeAll", { count: words.length })}
          </button>
        </>
      )}
      {open && (
        <SavedWordsDialog
          words={words}
          onRemove={(item) => {
            remove(item.id);
            if (words.length === 1) {
              setOpen(false);
            }
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </section>
  );
}
