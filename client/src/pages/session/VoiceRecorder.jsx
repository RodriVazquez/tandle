import { useEffect, useRef, useState } from "react";
import { formatClock } from "../../components/Countdown.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

// Tope de una nota (el servidor también lo valida: config.uploads.maxVoiceMs).
const MAX_VOICE_MS = 60 * 1000;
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

// Graba una nota de voz y la sube a la sesión. Sólo se muestra en sesiones extendidas.
export default function VoiceRecorder({ sessionId, onSent }) {
  const { t } = useI18n();
  const [mimeType] = useState(supportedType);
  const [recording, setRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [errorKey, setErrorKey] = useState(null);
  const recorder = useRef(null);
  const timers = useRef({});

  // Si la pantalla se desmonta grabando, se libera el micrófono.
  useEffect(
    () => () => {
      clearInterval(timers.current.tick);
      clearTimeout(timers.current.limit);
      releaseMicrophone(recorder.current?.stream);
    },
    [],
  );

  if (!mimeType) {
    return <p className="text-sm text-text-muted">{t("voice.unsupported")}</p>;
  }

  async function upload(blob, durationMs) {
    setUploading(true);
    const form = new FormData();
    form.append("audio", blob, "nota");
    form.append("durationMs", String(Math.max(1, Math.min(MAX_VOICE_MS, durationMs))));
    try {
      const data = await api.post(`/api/sessions/${sessionId}/voice`, form);
      onSent(data.message);
      setErrorKey(null);
    } catch (error) {
      setErrorKey(`voice.errors.${error.code ?? "INTERNAL"}`);
    } finally {
      setUploading(false);
    }
  }

  async function start() {
    setErrorKey(null);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setErrorKey("voice.errors.MIC_DENIED");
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
      upload(new Blob(chunks, { type: mimeType }), Date.now() - startedAt);
    };
    recorder.current = mediaRecorder;
    mediaRecorder.start();
    setRecording(true);
    setElapsedMs(0);
    timers.current.tick = setInterval(() => setElapsedMs(Date.now() - startedAt), TICK_MS);
    timers.current.limit = setTimeout(() => mediaRecorder.stop(), MAX_VOICE_MS);
  }

  function stop() {
    if (recorder.current?.state === "recording") {
      recorder.current.stop();
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={uploading}
          onClick={recording ? stop : start}
          aria-pressed={recording}
          className={`min-h-11 rounded-full px-5 font-semibold disabled:opacity-50 ${
            recording ? "bg-danger text-on-primary" : "border border-primary text-primary"
          }`}
        >
          {recording ? t("voice.stop") : t("voice.record")}
        </button>
        {recording && (
          <span role="status" className="tabular-nums">
            {formatClock(Math.floor(elapsedMs / 1000))} / {formatClock(MAX_VOICE_MS / 1000)}
          </span>
        )}
        {uploading && <span role="status">{t("voice.uploading")}</span>}
      </div>
      {errorKey && (
        <p role="alert" className="text-sm text-danger">
          {t(errorKey)}
        </p>
      )}
    </div>
  );
}
