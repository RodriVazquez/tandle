import { useRef, useState } from "react";
import { useI18n } from "../i18n/index.jsx";
import { formatClock } from "./Countdown.jsx";

// Botón para escuchar el audio de presentación de una persona: play/pausa con la duración.
// El audio se pide recién al tocar (preload "none"): una tarjeta del feed no descarga nada sola.
// `inRow`: sus partes se suman a la fila de quien lo usa (botones al lado) y el aviso de error va
// debajo, a lo ancho. El botón no se mueve al pasar el mouse (sólo se aclara un poco). `compact`: píldora chica (para ir al lado de un título); el área que se
// puede tocar sigue midiendo 44 px.
// `large`: botón grande con el color fuerte (tinta en claro, mostaza en oscuro), como en la ficha de
// un amigo; `fullWidth`: ocupa todo el ancho (celular).
export default function IntroAudioPlayer({
  userId,
  durationMs,
  name,
  inRow = false,
  compact = false,
  large = false,
  fullWidth = false,
}) {
  const { t } = useI18n();
  const audio = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const duration = formatClock(Math.max(1, Math.round(durationMs / 1000)));

  async function toggle() {
    const element = audio.current;
    if (!element.paused) {
      element.pause();
      return;
    }
    try {
      setFailed(false);
      await element.play();
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className={inRow ? "contents" : "flex flex-wrap items-center gap-2"}>
      <button
        type="button"
        data-testid="intro-audio"
        aria-pressed={playing}
        aria-label={t(playing ? "introAudio.pause" : "introAudio.listen", { name })}
        onClick={toggle}
        className={`flex cursor-pointer items-center rounded-full font-bold transition-opacity duration-150 ease-out hover:opacity-85 ${
          fullWidth ? "w-full justify-center" : "w-fit"
        } ${large ? "bg-primary-strong text-on-primary" : "bg-ink text-cream"} ${
          compact
            ? "relative min-h-7 gap-1.5 py-1 pr-3 pl-2 text-xs after:absolute after:-inset-2 after:content-['']"
            : large
              ? "min-h-14 gap-2.5 px-7 text-lg"
              : "min-h-11 gap-2 py-2 pr-4 pl-3 text-sm"
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={compact ? "h-3.5 w-3.5" : large ? "h-5.5 w-5.5" : "h-5 w-5"}
          fill="currentColor"
        >
          {playing ? (
            <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
          ) : (
            <path d="M8 5.5v13l11-6.5z" />
          )}
        </svg>
        <span>{t("introAudio.label")}</span>
        <span className="tabular-nums opacity-80">{duration}</span>
      </button>
      {failed && (
        <span
          role="alert"
          className={`text-sm font-semibold text-danger ${inRow ? "order-last basis-full" : ""}`}
        >
          {t("introAudio.playError")}
        </span>
      )}
      {/* biome-ignore lint/a11y/useMediaCaption: es una voz grabada por la persona, sin texto. */}
      <audio
        ref={audio}
        preload="none"
        src={`/api/users/${userId}/intro-audio`}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        className="hidden"
      />
    </div>
  );
}
