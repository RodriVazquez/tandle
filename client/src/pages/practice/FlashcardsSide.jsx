import { useI18n } from "../../i18n/index.jsx";

// Columna derecha de Tarjetas en escritorio: en qué tarjeta vas (con la barra de avance, el nivel y
// cuántas quedan) y tu vocabulario guardado (las últimas palabras).
export default function FlashcardsSide({ position, total, level, words }) {
  const { t } = useI18n();
  return (
    <aside className="flex flex-col gap-5">
      <section className="flex flex-col gap-4 rounded-card border border-border bg-raised p-6 shadow-soft">
        <h2 className="font-display text-xl font-extrabold">
          {t("flashcards.progress", { current: position, total })}
        </h2>
        <div aria-hidden="true" className="flex gap-1.5">
          {Array.from({ length: total }, (_, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: los tramos son posiciones fijas.
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ease-out ${
                i < position ? "bg-ink dark:bg-cream" : "bg-border"
              }`}
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {level && (
            <span className="tm-tag border-primary-strong bg-primary-strong text-on-primary">
              {t(`level.${level}`)}
            </span>
          )}
          <span className="tm-tag">
            {t("flashcards.toReview", { count: total - position + 1 })}
          </span>
        </div>
      </section>
      <section className="flex flex-col gap-2 rounded-card border border-border bg-raised p-6 shadow-soft">
        <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
          <h2 className="font-display text-xl font-extrabold">{t("practice.vocabTitle")}</h2>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6.5 4h11a1 1 0 0 1 1 1v15l-6.5-4-6.5 4V5a1 1 0 0 1 1-1Z" />
          </svg>
        </div>
        {words.length === 0 ? (
          <p className="pt-1 text-sm text-text-muted">{t("practice.vocabEmpty")}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {words.slice(0, 5).map((item) => (
              <li
                key={item.id}
                className="flex items-baseline justify-between gap-3 border-b border-border py-3 last:border-b-0"
              >
                <span lang={item.language} className="font-bold">
                  {item.word}
                </span>
                <span className="text-right text-text-muted">{item.translation}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}
