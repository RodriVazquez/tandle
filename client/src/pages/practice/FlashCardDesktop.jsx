import { useState } from "react";
import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import SpeakButton from "../../components/SpeakButton.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { Example, GRADES, SaveIcon } from "./FlashCardParts.jsx";

// Tarjeta de repaso en escritorio: una sola tarjeta grande, con el personaje a la derecha. Arriba
// el marcador para guardar (a la izquierda) y el idioma. Antes de revelar: la palabra grande y
// "Mostrar respuesta". Después: la palabra chica con su parlante, la traducción grande, el ejemplo
// y las tres opciones. Mismos data-testid que la versión de celular.
export default function FlashCardDesktop({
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
  const [revealed, setRevealed] = useState(false);
  return (
    <section
      data-testid="flashcard"
      data-card-id={card.id}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === "card-out") {
          onLeft();
        }
      }}
      className={`tm-card flex h-full min-h-96 flex-col bg-sky [overflow:clip] p-8 short:p-6 ${leaving ? "animate-card-out" : "animate-page-in"}`}
    >
      <PokeImage
        src={CHARACTERS.rue}
        className="absolute -right-[4%] -bottom-[14%] w-[38%] max-w-md -rotate-6"
      />
      {/* Antes de revelar, el idioma ocupa el lugar del marcador. Al revelar, marcador e idioma se
          deslizan juntos, en un solo movimiento, y el marcador aparece con un fundido. Sólo se anima
          transform y opacidad, así va fluido. */}
      <div className="relative flex">
        <div
          className={`flex items-center gap-3 transition-transform duration-350 ease-smooth will-change-transform ${
            revealed ? "translate-x-0" : "-translate-x-16"
          }`}
        >
          <span
            className={`transition-opacity duration-350 ease-smooth ${
              revealed ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <button
              type="button"
              aria-pressed={saved}
              aria-label={saved ? t("flashcards.saved") : t("flashcards.save")}
              title={saved ? t("flashcards.saved") : t("flashcards.save")}
              tabIndex={revealed ? 0 : -1}
              aria-hidden={revealed ? undefined : true}
              onClick={onToggleSave}
              className="tm-press flex h-13 w-13 items-center justify-center rounded-full bg-ink text-cream"
            >
              <SaveIcon filled={saved} />
            </button>
          </span>
          <span className="rounded-full bg-ink px-5 py-2.5 text-base font-bold text-cream">
            {languageName}
          </span>
        </div>
      </div>

      <div className="relative mt-6 flex min-h-0 flex-1 flex-col short:mt-4">
        <div className="flex items-center gap-4">
          <SpeakButton
            text={card.word}
            language={card.language}
            label={t("flashcards.listen", { word: card.word })}
            size={revealed ? "h-13 w-13" : "h-16 w-16 short:h-13 short:w-13"}
          />
          <h2
            data-testid="flashcard-word"
            lang={card.language}
            className={`font-display font-extrabold break-words ${
              revealed
                ? "text-[clamp(26px,2.4vw,40px)] leading-tight"
                : "text-[clamp(64px,min(8vw,13dvh),140px)] leading-none tracking-tight"
            }`}
          >
            {card.word}
          </h2>
        </div>

        {revealed ? (
          <div className="flex max-w-[60%] animate-page-in flex-col">
            <p
              data-testid="flashcard-translation"
              className="mt-2 font-display text-[clamp(56px,min(7vw,12dvh),128px)] leading-none font-black tracking-tight"
            >
              {card.translation}
            </p>
            <div className="mt-5 flex flex-col gap-1 short:mt-3">
              <p className="text-sm font-extrabold tracking-wide text-ink/70 uppercase">
                {t("flashcards.example")}
              </p>
              <p className="text-xl font-bold short:text-lg">
                <Example text={card.example} word={card.word} language={card.language} />
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-6 text-xl font-bold">{t("flashcards.hint", { language: nativeName })}</p>
        )}

        <div className="mt-auto pt-5">
          {revealed ? (
            <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
              <legend className="mb-3 text-lg font-bold">{t("flashcards.rateQuestion")}</legend>
              <div className="flex flex-wrap gap-3">
                {GRADES.map((grade) => (
                  <button
                    key={grade.value}
                    type="button"
                    disabled={grading}
                    onClick={() => onGrade(grade.value)}
                    className="tm-btn min-h-13 gap-2.5 rounded-2xl border-2 border-ink bg-cream px-6 text-lg text-ink hover:brightness-95"
                  >
                    <span aria-hidden="true" className={`h-3 w-3 rounded-full ${grade.dot}`} />
                    {t(`flashcards.grades.${grade.value}`)}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="tm-btn bg-ink px-10 text-lg text-cream"
            >
              {t("flashcards.reveal")}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
