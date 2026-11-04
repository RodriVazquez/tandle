import { useState } from "react";
import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import SpeakButton from "../../components/SpeakButton.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { Example, GRADES, SaveIcon } from "../practice/FlashCardParts.jsx";

// Palabras de muestra: del idioma que aprende quien mira la landing (inglés si la página está en
// español, español si está en inglés).
const DECKS = {
  es: [
    { word: "friend", translation: "amigo", example: "My best friend lives in London." },
    { word: "journey", translation: "viaje", example: "The journey took three hours." },
    { word: "sunrise", translation: "amanecer", example: "We woke up early to see the sunrise." },
  ],
  en: [
    { word: "amigo", translation: "friend", example: "Mi mejor amigo vive en Madrid." },
    { word: "viaje", translation: "journey", example: "El viaje duró tres horas." },
    {
      word: "amanecer",
      translation: "sunrise",
      example: "Nos levantamos temprano para ver el amanecer.",
    },
  ],
};

// La tarjeta de repaso de escritorio (FlashCardDesktop) para la landing, y funciona igual: el
// parlante dice la palabra, "Mostrar respuesta" la da vuelta (traducción, ejemplo y "¿Qué tan difícil
// te pareció?") y al elegir una dificultad se desliza hacia la derecha, sale de la pantalla y entra
// la siguiente palabra. Un poco más baja y apaisada que la de la app, con todo un poco más chico.
export default function MockFlash({ className = "" }) {
  const { t, lang } = useI18n();
  const deck = DECKS[lang] ?? DECKS.es;
  const language = t("landing.mock.learningCode");
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const card = deck[index % deck.length];

  function next() {
    setIndex((current) => current + 1);
    setRevealed(false);
    setLeaving(false);
    setSaved(false);
  }

  return (
    <section
      key={index}
      aria-label={t("flashcards.title")}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === "swipe-right") {
          next();
        }
      }}
      className={`tm-card flex flex-col bg-sky [overflow:clip] p-6 text-ink shadow-card ${
        leaving ? "pointer-events-none animate-swipe-right" : "animate-page-in"
      } ${className}`}
    >
      <PokeImage
        src={CHARACTERS.rue}
        className={`absolute -right-[4%] -bottom-[14%] w-[38%] -rotate-6 transition-opacity duration-300 ease-out ${
          revealed ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      />
      {/* Como en la app: al revelar, el marcador aparece y empuja al idioma. */}
      <div className="relative flex">
        <div
          className={`flex items-center gap-3 transition-transform duration-350 ease-smooth ${
            revealed ? "translate-x-0" : "-translate-x-14"
          }`}
        >
          <span
            className={`transition-opacity duration-350 ease-smooth ${revealed ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            <button
              type="button"
              aria-pressed={saved}
              aria-label={saved ? t("flashcards.saved") : t("flashcards.save")}
              title={saved ? t("flashcards.saved") : t("flashcards.save")}
              tabIndex={revealed ? 0 : -1}
              aria-hidden={revealed ? undefined : true}
              onClick={() => setSaved((current) => !current)}
              className="tm-press flex h-11 w-11 items-center justify-center rounded-full bg-ink text-cream"
            >
              <SaveIcon filled={saved} />
            </button>
          </span>
          <span className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-cream">
            {t("landing.mock.learningLabel")}
          </span>
        </div>
      </div>

      <div className="relative mt-4 flex min-h-0 flex-1 flex-col">
        <div className="flex items-center gap-4">
          <SpeakButton
            text={card.word}
            language={language}
            label={t("flashcards.listen", { word: card.word })}
            size={revealed ? "h-11 w-11" : "h-13 w-13"}
          />
          <p
            lang={language}
            className={`font-display font-extrabold break-words ${
              revealed
                ? "text-[26px] leading-tight"
                : "text-[clamp(44px,4.6vw,64px)] leading-none tracking-tight"
            }`}
          >
            {card.word}
          </p>
        </div>

        {revealed ? (
          <div className="flex max-w-[70%] animate-page-in flex-col">
            <p
              lang={t("landing.mock.nativeCode")}
              className="mt-1 font-display text-[clamp(38px,3.8vw,52px)] leading-none font-black tracking-tight"
            >
              {card.translation}
            </p>
            <div className="mt-2.5 flex flex-col gap-0.5">
              <p className="text-xs font-extrabold tracking-wide text-ink/70 uppercase">
                {t("flashcards.example")}
              </p>
              <p className="text-base font-bold">
                <Example text={card.example} word={card.word} language={language} />
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-lg font-bold">
            {t("flashcards.hint", { language: t("landing.mock.native") })}
          </p>
        )}

        <div className="mt-auto pt-3">
          {revealed ? (
            <fieldset className="m-0 flex flex-col border-0 p-0">
              <legend className="mb-2 text-base font-bold">{t("flashcards.rateQuestion")}</legend>
              <div className="flex flex-wrap gap-2.5">
                {GRADES.map((grade) => (
                  <button
                    key={grade.value}
                    type="button"
                    onClick={() => setLeaving(true)}
                    className="tm-btn min-h-11 gap-2 rounded-2xl border-2 border-ink bg-cream px-5 text-base text-ink hover:brightness-95"
                  >
                    <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${grade.dot}`} />
                    {t(`flashcards.grades.${grade.value}`)}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="tm-btn min-h-12 bg-ink px-8 text-base text-cream"
            >
              {t("flashcards.reveal")}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
