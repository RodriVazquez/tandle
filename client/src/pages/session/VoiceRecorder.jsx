import { useState } from "react";
import { formatClock } from "../../components/Countdown.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { useAudioRecorder } from "../../lib/useAudioRecorder.js";
import { useReportWhile } from "./usePartnerActivity.js";

// Tope de una nota (el servidor también lo valida: config.uploads.maxVoiceMs).
const MAX_VOICE_MS = 60 * 1000;

// Graba una nota de voz y la sube a la sesión. Disponible desde el inicio de la sesión.
// `compact`: sólo un botón cuadrado con el micrófono (al lado del campo, en escritorio); el tiempo
// y los errores aparecen en un globito arriba del botón.
// `small`: el botón compacto de 48 px (celular).
export default function VoiceRecorder({ sessionId, onSent, compact = false, small = false }) {
  const { t } = useI18n();
  const [uploading, setUploading] = useState(false);
  const [errorKey, setErrorKey] = useState(null);
  const recorder = useAudioRecorder({ maxMs: MAX_VOICE_MS, onRecorded: upload });
  // Mientras graba, el compañero ve "está grabando un audio…".
  useReportWhile(sessionId, "recording", recorder.recording);

  if (!recorder.mimeType) {
    return compact ? null : <p className="text-sm text-text-muted">{t("voice.unsupported")}</p>;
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

  if (compact) {
    const bubble =
      shownError || recorder.recording || uploading
        ? (shownError && t(shownError)) ||
          (uploading && t("voice.uploading")) ||
          `${formatClock(Math.floor(recorder.elapsedMs / 1000))} / ${formatClock(MAX_VOICE_MS / 1000)}`
        : null;
    return (
      <div className="relative">
        <button
          type="button"
          disabled={uploading}
          onClick={recorder.recording ? recorder.stop : start}
          aria-pressed={recorder.recording}
          aria-label={recorder.recording ? t("voice.stop") : t("voice.record")}
          title={recorder.recording ? t("voice.stop") : t("voice.record")}
          className={`tm-press flex shrink-0 items-center justify-center rounded-2xl border-2 ${
            small ? "h-12 w-12" : "h-14 w-14"
          } ${
            recorder.recording
              ? "border-danger bg-danger text-on-primary"
              : "border-outline text-text"
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill={recorder.recording ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {recorder.recording ? (
              <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
            ) : (
              <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
            )}
          </svg>
        </button>
        {bubble && (
          <p
            role={shownError ? "alert" : "status"}
            className={`absolute right-0 bottom-full mb-2 rounded-tile border border-border bg-raised px-3 py-1.5 text-sm font-semibold whitespace-nowrap shadow-soft tabular-nums ${
              shownError ? "text-danger" : ""
            }`}
          >
            {bubble}
          </p>
        )}
      </div>
    );
  }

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
