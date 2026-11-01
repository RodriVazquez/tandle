import { useRef, useState } from "react";
import { useI18n } from "../i18n/index.jsx";
import { formatClock } from "./Countdown.jsx";

// Botón para escuchar el audio de presentación de una persona: play/pausa con la duración.
// El audio se pide recién al tocar (preload "none"): una tarjeta del feed no descarga nada sola.
export default function IntroAudioPlayer({ userId, durationMs, name }) {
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
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        data-testid="intro-audio"
        aria-pressed={playing}
        aria-label={t(playing ? "introAudio.pause" : "introAudio.listen", { name })}
        onClick={toggle}
        className="tm-press flex min-h-11 w-fit items-center gap-2 rounded-full bg-ink py-2 pr-4 pl-3 text-sm font-bold text-cream"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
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
        <span role="alert" className="text-sm font-semibold text-danger">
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
