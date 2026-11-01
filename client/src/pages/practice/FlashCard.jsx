import { useState } from "react";
import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import { useI18n } from "../../i18n/index.jsx";
import SaveWordButton from "./SaveWordButton.jsx";

// De lo más fácil a lo más difícil. "Otra vez" (again) no se ofrece: la tarjeta no se repite el
// mismo día; el servidor lo sigue aceptando.
const GRADES = ["easy", "good", "hard"];

// Color de cada opción: verde fácil, celeste intermedio, rojo difícil.
const GRADE_BG = {
  easy: "bg-sage",
  good: "bg-sky",
  hard: "bg-red",
};

// Pilón: una capa por cada tarjeta que queda (hasta 9), apenas corrida hacia abajo y hacia adentro,
// así se ve cuántas faltan y el mazo se achica a medida que avanzás. Clases escritas enteras para
// que Tailwind las genere.
const DECK_LAYERS = [
  "inset-x-0.5 top-0.75 -bottom-0.75",
  "inset-x-1 top-1.5 -bottom-1.5",
  "inset-x-1.5 top-2.25 -bottom-2.25",
  "inset-x-2 top-3 -bottom-3",
  "inset-x-2.5 top-3.75 -bottom-3.75",
  "inset-x-3 top-4.5 -bottom-4.5",
  "inset-x-3.5 top-5.25 -bottom-5.25",
  "inset-x-4 top-6 -bottom-6",
  "inset-x-4.5 top-6.75 -bottom-6.75",
];
const MAX_LAYERS = DECK_LAYERS.length;

// Chip del idioma de la tarjeta: píldora oscura con el nombre del idioma.
function LanguageChip({ name }) {
  return (
    <span className="relative w-fit rounded-full bg-ink px-4 py-2 text-sm font-bold text-cream">
      {name}
    </span>
  );
}

// La próxima tarjeta, quieta debajo de la actual y en su mismo lugar: cuando la actual sale
// volando ya se ve su contenido, y al pasar ocupa el lugar sin saltos.
function UpcomingFace({ card, languageName, nativeName }) {
  const { t } = useI18n();
  return (
    <div aria-hidden="true" className="tm-card absolute inset-0 flex flex-col bg-mustard p-6">
      <img
        src={CHARACTERS.rue}
        alt=""
        className="pointer-events-none absolute -right-12 -bottom-12 w-56 -rotate-8"
      />
      <LanguageChip name={languageName} />
      <p
        lang={card.language}
        className="relative mt-12 font-display text-word font-extrabold break-words"
      >
        {card.word}
      </p>
      <div className="relative mt-auto grid max-w-3/5 pt-6">
        <p className="text-lg font-bold">{t("flashcards.hint", { language: nativeName })}</p>
      </div>
    </div>
  );
}

export default function FlashCard({
  card,
  languageName,
  onGrade,
  grading,
  leaving,
  onLeft,
  remaining,
  upcoming,
  nativeName,
  saved,
  onToggleSave,
}) {
  const { t } = useI18n();
  const [revealed, setRevealed] = useState(false);
  const layers = Math.min(Math.max(remaining, 0), MAX_LAYERS);
  // Al revelar, lo anterior se va rápido (150 ms) y recién después aparece lo nuevo con un fundido
  // que sube apenas: nunca se ven los dos a la vez.
  const shown = "visible translate-y-0 opacity-100";
  const hidden = "invisible translate-y-2 opacity-0";
  return (
    <>
      {/* Espacio fijo debajo del mazo (el de las 9 capas): así la tarjeta no cambia de alto cuando el
          pilón se achica y nada salta al pasar a la siguiente. */}
      <div className="relative mb-8.25 flex min-h-76 flex-1 flex-col">
        {DECK_LAYERS.slice(0, layers)
          .map((position, i) => (
            <div
              key={position}
              aria-hidden="true"
              className={`absolute rounded-card ${position} ${
                i % 2 === 0 ? "bg-mustard-deep" : "bg-mustard-edge"
              }`}
            />
          ))
          .reverse()}
        {upcoming && (
          <UpcomingFace card={upcoming} languageName={languageName} nativeName={nativeName} />
        )}
        <section
          data-testid="flashcard"
          data-card-id={card.id}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && event.animationName === "card-out") {
              onLeft();
            }
          }}
          className={`tm-card flex flex-1 flex-col bg-mustard p-6 ${leaving ? "animate-card-out" : ""}`}
        >
          <PokeImage
            src={CHARACTERS.rue}
            className="absolute -right-12 -bottom-12 w-56 -rotate-8"
          />
          <div className="relative flex items-start justify-between gap-3">
            <LanguageChip name={languageName} />
            <SaveWordButton saved={saved} visible={revealed} onToggle={onToggleSave} />
          </div>
          <h2
            data-testid="flashcard-word"
            lang={card.language}
            className="relative mt-12 font-display text-word font-extrabold break-words"
          >
            {card.word}
          </h2>
          <div className="relative mt-auto grid max-w-3/5 pt-6">
            <p
              className={`col-start-1 row-start-1 self-end text-lg font-bold transition-all duration-150 ease-out ${
                revealed ? hidden : shown
              }`}
            >
              {t("flashcards.hint", { language: nativeName })}
            </p>
            <div
              className={`col-start-1 row-start-1 flex flex-col gap-3 transition-all delay-150 duration-400 ease-smooth ${
                revealed ? shown : hidden
              }`}
            >
              <div className="flex flex-col gap-0.5">
                <p className="text-xs font-extrabold tracking-wide uppercase">
                  {t("flashcards.inLanguage", { language: nativeName })}
                </p>
                <p
                  data-testid="flashcard-translation"
                  className="font-display text-mid font-extrabold"
                >
                  {revealed ? card.translation : ""}
                </p>
              </div>
              <div className="flex flex-col gap-0.5">
                <p className="text-xs font-extrabold tracking-wide uppercase">
                  {t("flashcards.example")}
                </p>
                <p lang={card.language} className="font-semibold italic">
                  {revealed ? `“${card.example}”` : ""}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
      <div className="grid">
        <button
          type="button"
          disabled={revealed}
          onClick={() => setRevealed(true)}
          className={`tm-btn col-start-1 row-start-1 self-end bg-primary-strong text-lg text-on-primary ${
            revealed ? hidden : shown
          }`}
        >
          {t("flashcards.reveal")}
        </button>
        <fieldset
          disabled={!revealed}
          className={`col-start-1 row-start-1 m-0 flex flex-col border-0 p-0 transition-all delay-150 duration-400 ease-smooth ${
            revealed ? shown : hidden
          }`}
        >
          <legend className="mb-2 text-sm font-bold text-text-muted">{t("flashcards.rate")}</legend>
          <div className="grid grid-cols-3 gap-2">
            {GRADES.map((grade) => (
              <button
                key={grade}
                type="button"
                disabled={grading || !revealed}
                onClick={() => onGrade(grade)}
                className={`tm-btn min-h-12 rounded-2xl px-1 text-sm text-ink ${GRADE_BG[grade]}`}
              >
                {t(`flashcards.grades.${grade}`)}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
    </>
  );
}
