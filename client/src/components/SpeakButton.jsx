import { useEffect, useState } from "react";

// Lector de voz del navegador (Web Speech API): sin servidor ni claves. Si el navegador no lo
// tiene, o ya cargó sus voces y ninguna es del idioma pedido, el botón no se muestra.
function speechAvailable() {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window
  );
}

// Las voces llegan después de cargar la página en algunos navegadores (evento voiceschanged).
function useVoices() {
  const [voices, setVoices] = useState(() =>
    speechAvailable() ? window.speechSynthesis.getVoices() : [],
  );
  useEffect(() => {
    if (!speechAvailable()) {
      return undefined;
    }
    const synth = window.speechSynthesis;
    const update = () => setVoices(synth.getVoices());
    synth.addEventListener?.("voiceschanged", update);
    return () => synth.removeEventListener?.("voiceschanged", update);
  }, []);
  return voices;
}

function voiceFor(voices, language) {
  return voices.find((voice) => voice.lang?.toLowerCase().startsWith(language));
}

function canSpeakWith(voices, language) {
  if (!speechAvailable()) {
    return false;
  }
  // Lista vacía: el navegador no informa sus voces, pero puede leer igual con la de defecto.
  return voices.length === 0 || Boolean(voiceFor(voices, language));
}

export function useCanSpeak(language) {
  return canSpeakWith(useVoices(), language);
}

// Botón redondo con el ícono de parlante: lee `text` en `language` ("es" | "en").
// `size`: clases de alto y ancho del círculo (44 px por defecto).
export default function SpeakButton({ text, language, label, size = "h-11 w-11" }) {
  const voices = useVoices();
  // Al pasar el mouse las ondas se mueven una sola vez y terminan; si el cursor vuelve a entrar
  // mientras se mueven, no se reinician.
  const [waving, setWaving] = useState(false);
  if (!canSpeakWith(voices, language)) {
    return null;
  }

  function speak() {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = language;
    const voice = voiceFor(voices, language);
    if (voice) {
      utterance.voice = voice;
    }
    utterance.rate = 0.9;
    synth.speak(utterance);
  }

  return (
    <button
      type="button"
      aria-label={label}
      onClick={speak}
      onMouseEnter={() => setWaving(true)}
      data-testid="speak-button"
      className={`tm-press flex ${size} shrink-0 items-center justify-center rounded-full bg-ink text-cream`}
    >
      <SpeakerIcon waving={waving} onWaved={() => setWaving(false)} />
    </button>
  );
}

// Mismo círculo pero sin acción: para la cara de la próxima tarjeta, que es sólo decorativa.
export function SpeakerBadge() {
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-cream">
      <SpeakerIcon />
    </span>
  );
}

// `waving`: las ondas se encienden una vez, una tras otra; `onWaved` avisa cuando terminan.
function SpeakerIcon({ waving = false, onWaved }) {
  const wave = (late) =>
    `origin-[11px_12px] ${waving ? (late ? "animate-sound-wave-late" : "animate-sound-wave") : ""}`;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5.5 w-5.5 overflow-visible"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" className={wave(false)} />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" className={wave(true)} onAnimationEnd={onWaved} />
    </svg>
  );
}
