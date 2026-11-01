import { useEffect, useRef, useState } from "react";

const TICK_MS = 250;
// En orden de preferencia; Safari sólo graba audio/mp4.
const CANDIDATE_TYPES = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"];

// Libera el micrófono (apaga el indicador de grabación del navegador).
function releaseMicrophone(stream) {
  for (const track of stream?.getTracks() ?? []) {
    track.stop();
  }
}

function supportedType() {
  if (typeof window === "undefined" || typeof window.MediaRecorder === "undefined") {
    return null;
  }
  return CANDIDATE_TYPES.find((type) => window.MediaRecorder.isTypeSupported(type)) ?? null;
}

// Grabación con el micrófono, compartida por las notas de voz y el audio de presentación.
// Corta sola al llegar a `maxMs` y entrega el resultado a `onRecorded(blob, durationMs)`, con la
// duración ya acotada a 1..maxMs. `mimeType` es null si el navegador no puede grabar.
export function useAudioRecorder({ maxMs, onRecorded }) {
  const [mimeType] = useState(supportedType);
  const [recording, setRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [micDenied, setMicDenied] = useState(false);
  const recorder = useRef(null);
  const timers = useRef({});
  // Siempre la última versión del callback, sin reiniciar la grabación si cambia.
  const onRecordedRef = useRef(onRecorded);
  onRecordedRef.current = onRecorded;

  // Si la pantalla se desmonta grabando, se libera el micrófono.
  useEffect(
    () => () => {
      clearInterval(timers.current.tick);
      clearTimeout(timers.current.limit);
      releaseMicrophone(recorder.current?.stream);
    },
    [],
  );

  async function start() {
    setMicDenied(false);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setMicDenied(true);
      return;
    }
    const chunks = [];
    const startedAt = Date.now();
    const mediaRecorder = new MediaRecorder(stream, { mimeType });
    mediaRecorder.ondataavailable = (event) => chunks.push(event.data);
    mediaRecorder.onstop = () => {
      releaseMicrophone(stream);
      clearInterval(timers.current.tick);
      clearTimeout(timers.current.limit);
      setRecording(false);
      const durationMs = Math.max(1, Math.min(maxMs, Date.now() - startedAt));
      onRecordedRef.current(new Blob(chunks, { type: mimeType }), durationMs);
    };
    recorder.current = mediaRecorder;
    mediaRecorder.start();
    setRecording(true);
    setElapsedMs(0);
    timers.current.tick = setInterval(() => setElapsedMs(Date.now() - startedAt), TICK_MS);
    timers.current.limit = setTimeout(() => mediaRecorder.stop(), maxMs);
  }

  function stop() {
    if (recorder.current?.state === "recording") {
      recorder.current.stop();
    }
  }

  return { mimeType, recording, elapsedMs, micDenied, start, stop };
}
