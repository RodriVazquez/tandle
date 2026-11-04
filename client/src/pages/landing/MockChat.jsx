import { CHARACTERS } from "../../components/characters.js";
import { TranslateIcon } from "../session/ChatMessage.jsx";

// Burbujas del chat de la sesión (ChatMessage), para los mockups de la landing. `mine`: lila a la
// derecha. Las del compañero van a la izquierda con su personaje, en el color de burbuja de la app
// (`onSurface`: sobre una tarjeta). `translation`: abre la traducción adentro, como al tocar el
// botón de traducir. `translatable`: muestra ese botón. `bubbleClass`: clases extra de la burbuja.
export function MockBubble({
  text,
  lang,
  mine = false,
  translation,
  translationLang,
  translatable = true,
  onSurface = false,
  avatar = "zeli",
  bubbleClass = "",
}) {
  const bubble = (
    <div
      className={`min-w-0 rounded-bubble px-4 py-3 text-lg leading-snug ${bubbleClass} ${
        mine
          ? "rounded-br-sm bg-lilac text-ink"
          : `rounded-bl-sm text-text ${onSurface ? "bg-raised" : "bg-tile"}`
      }`}
    >
      <div className="flex items-start gap-3">
        <p lang={lang} className="min-w-0 flex-1">
          {text}
        </p>
        {translatable && (
          <span
            className={`-my-0.5 -mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              translation ? (mine ? "bg-ink/25" : "bg-text/22") : mine ? "bg-ink/12" : "bg-text/10"
            }`}
          >
            <TranslateIcon />
          </span>
        )}
      </div>
      {translation && (
        <p
          lang={translationLang}
          className={`mt-2.5 border-t pt-2.5 text-base italic ${mine ? "border-ink/15" : "border-text/15"}`}
        >
          {translation}
        </p>
      )}
    </div>
  );
  if (mine) {
    return <div className="flex max-w-4/5 flex-col self-end">{bubble}</div>;
  }
  return (
    <div className="flex max-w-11/12 items-end gap-2 self-start">
      <span className="flex w-9.5 shrink-0 justify-center">
        {avatar && <img src={CHARACTERS[avatar]} alt="" className="w-9.5" />}
      </span>
      {bubble}
    </div>
  );
}
