import { useState } from "react";
import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import SpeakButton, { useCanSpeak } from "../../components/SpeakButton.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { Example, GRADES, SaveIcon } from "./FlashCardParts.jsx";

// Tamaño de la palabra grande según su parte más larga: las cortas bien grandes, como en el diseño;
// las largas más chicas, para que no se corten a la mitad. Clases enteras para que Tailwind las vea.
function bigSize(text, sizes) {
  const longest = Math.max(...text.split(/\s+/).map((part) => part.length));
  return longest <= 6 ? sizes[0] : longest <= 9 ? sizes[1] : sizes[2];
}
const WORD_SIZES = [
  "text-[clamp(52px,min(24vw,12dvh),104px)]",
  "text-[clamp(40px,min(15vw,9dvh),72px)]",
  "text-[clamp(32px,min(11vw,7dvh),56px)]",
];
const TRANSLATION_SIZES = [
  "text-[clamp(48px,min(22vw,11dvh),96px)]",
  "text-[clamp(38px,min(14vw,8dvh),68px)]",
  "text-[clamp(30px,min(10.5vw,6.5dvh),52px)]",
];

// Tarjeta de repaso en celular y tablet: misma idea que la de escritorio, en una columna. Arriba el
// marcador para guardar y el idioma. Antes de revelar: la palabra grande, "Escucha cómo se dice",
// la pista, Rue asomando a la derecha y "Mostrar respuesta". Después: la palabra chica con su
// parlante, la traducción grande, el ejemplo y las tres opciones. Al puntuar sale volando y la
// siguiente entra con un fundido, como en escritorio.
export default function FlashCard({
  card,
  languageName,
  nativeName,
  onGrade,
  grading,
  leaving,
  onLeft,
  saved,
  onToggleSave,
}) {
  const { t } = useI18n();
  const canSpeak = useCanSpeak(card.language);
  const [revealed, setRevealed] = useState(false);
  const listen = t("flashcards.listen", { word: card.word });
  return (
    <section
      data-testid="flashcard"
      data-card-id={card.id}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === "card-out") {
          onLeft();
        }
      }}
      className={`tm-card flex min-h-0 flex-1 flex-col bg-sky [overflow:clip] p-6 text-ink [container-type:size] max-[380px]:p-5 short:p-5 ${
        leaving ? "animate-card-out" : "animate-page-in"
      }`}
    >
      {/* Rue asoma por la derecha mientras se piensa la respuesta, medida con el alto de la tarjeta
          (cqh) para que no tape la palabra ni "Escucha cómo se dice" en celulares bajos (ahí queda
          medio detrás del botón). Al revelar se va con un fundido. */}
      <PokeImage
        src={CHARACTERS.rue}
        className={`absolute right-0 -bottom-[5cqh] h-[72cqh] translate-x-[26%] [@media(max-height:820px)]:h-[60cqh] w-auto max-w-none -rotate-6 transition-opacity duration-300 ease-out ${
          revealed ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      />
      <div className="relative flex items-center gap-3">
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? t("flashcards.saved") : t("flashcards.save")}
          title={saved ? t("flashcards.saved") : t("flashcards.save")}
          onClick={onToggleSave}
          className={`tm-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-ink ${
            saved ? "bg-ink text-cream" : "text-ink"
          }`}
        >
          <SaveIcon filled={saved} />
        </button>
        <span className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-cream">
          {languageName}
        </span>
      </div>

      {revealed ? (
        <div className="relative mt-6 flex animate-page-in flex-col short:mt-4">
          <div className="flex items-center gap-3">
            <SpeakButton
              text={card.word}
              language={card.language}
              label={listen}
              size="h-12 w-12"
            />
            <h2
              data-testid="flashcard-word"
              lang={card.language}
              className="font-display text-2xl leading-tight font-extrabold break-words"
            >
              {card.word}
            </h2>
          </div>
          <p
            data-testid="flashcard-translation"
            className={`mt-4 short:mt-2.5 font-display ${bigSize(card.translation, TRANSLATION_SIZES)} leading-none font-black tracking-tight break-words`}
          >
            {card.translation}
          </p>
          <div className="mt-7 flex flex-col gap-1 short:mt-4">
            <p className="text-xs font-extrabold tracking-wide text-ink/70 uppercase">
              {t("flashcards.example")}
            </p>
            <p className="text-lg leading-snug font-bold">
              <Example text={card.example} word={card.word} language={card.language} />
            </p>
          </div>
        </div>
      ) : (
        <div className="relative flex flex-col">
          <h2
            data-testid="flashcard-word"
            lang={card.language}
            className={`mt-6 short:mt-4 font-display ${bigSize(card.word, WORD_SIZES)} leading-none font-extrabold tracking-tight break-words`}
          >
            {card.word}
          </h2>
          {canSpeak && (
            <div className="mt-6 flex items-center gap-3 short:mt-4">
              <SpeakButton
                text={card.word}
                language={card.language}
                label={listen}
                size="h-12 w-12"
              />
              <span aria-hidden="true" className="text-lg font-bold">
                {t("flashcards.listenHint")}
              </span>
            </div>
          )}
          <p className="mt-6 max-w-[44%] text-lg leading-snug font-bold short:mt-4">
            {t("flashcards.hint", { language: nativeName })}
          </p>
        </div>
      )}

      <div className="relative mt-auto pt-6 short:pt-4">
        {revealed ? (
          <fieldset className="m-0 flex animate-page-in flex-col border-0 p-0">
            <legend className="mb-3 text-lg font-bold short:mb-2 short:text-base">
              {t("flashcards.rateQuestion")}
            </legend>
            <div className="grid grid-cols-3 gap-2 max-[400px]:grid-cols-[1fr_1.3fr_1fr] max-[380px]:gap-1.5">
              {GRADES.map((grade) => (
                <button
                  key={grade.value}
                  type="button"
                  disabled={grading}
                  onClick={() => onGrade(grade.value)}
                  className="tm-btn min-h-13 short:min-h-12 gap-1.5 rounded-2xl border-2 border-ink bg-cream px-0.5 text-sm max-[380px]:gap-1 max-[380px]:px-0 text-ink hover:brightness-95 min-[400px]:text-base"
                >
                  <span
                    aria-hidden="true"
                    className={`h-2.5 w-2.5 shrink-0 rounded-full max-[380px]:h-2 max-[380px]:w-2 ${grade.dot}`}
                  />
                  {t(`flashcards.grades.${grade.value}`)}
                </button>
              ))}
            </div>
          </fieldset>
        ) : (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="tm-btn w-full rounded-2xl bg-ink text-lg text-cream short:min-h-13"
          >
            {t("flashcards.reveal")}
          </button>
        )}
      </div>
    </section>
  );
}
