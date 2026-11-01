import { useState } from "react";
import { formatClock } from "../../components/Countdown.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { useAudioRecorder } from "../../lib/useAudioRecorder.js";

// Tope de una nota (el servidor también lo valida: config.uploads.maxVoiceMs).
const MAX_VOICE_MS = 60 * 1000;

// Graba una nota de voz y la sube a la sesión. Disponible desde el inicio de la sesión.
export default function VoiceRecorder({ sessionId, onSent }) {
  const { t } = useI18n();
  const [uploading, setUploading] = useState(false);
  const [errorKey, setErrorKey] = useState(null);
  const recorder = useAudioRecorder({ maxMs: MAX_VOICE_MS, onRecorded: upload });

  if (!recorder.mimeType) {
    return <p className="text-sm text-text-muted">{t("voice.unsupported")}</p>;
  }

  async function upload(blob, durationMs) {
    setUploading(true);
    const form = new FormData();
    form.append("audio", blob, "nota");
    form.append("durationMs", String(durationMs));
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

  function start() {
    setErrorKey(null);
    recorder.start();
  }

  const shownError = recorder.micDenied ? "voice.errors.MIC_DENIED" : errorKey;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={uploading}
          onClick={recorder.recording ? recorder.stop : start}
          aria-pressed={recorder.recording}
          className={`tm-btn ${
            recorder.recording ? "bg-danger text-on-primary" : "border-2 border-outline text-text"
          }`}
        >
          {recorder.recording ? t("voice.stop") : t("voice.record")}
        </button>
        {recorder.recording && (
          <span role="status" className="tabular-nums">
            {formatClock(Math.floor(recorder.elapsedMs / 1000))} /{" "}
            {formatClock(MAX_VOICE_MS / 1000)}
          </span>
        )}
        {uploading && <span role="status">{t("voice.uploading")}</span>}
      </div>
      {shownError && (
        <p role="alert" className="text-sm text-danger">
          {t(shownError)}
        </p>
      )}
    </div>
  );
}
