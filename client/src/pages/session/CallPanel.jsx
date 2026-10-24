import { useEffect, useRef, useState } from "react";
import { tierById } from "../../call/quality.js";
import { useI18n } from "../../i18n/index.jsx";

// Conecta un MediaStream a un <video>. Devuelve si el navegador bloqueó la reproducción.
function useStreamVideo(stream) {
  const ref = useRef(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) {
      return;
    }
    video.srcObject = stream ?? null;
    if (stream) {
      video.play().then(
        () => setBlocked(false),
        () => setBlocked(true),
      );
    }
  }, [stream]);

  function retry() {
    ref.current?.play().then(
      () => setBlocked(false),
      () => setBlocked(true),
    );
  }

  return { ref, blocked, retry };
}

const control =
  "min-h-11 flex-1 rounded-full border px-3 text-sm font-semibold transition-opacity duration-150 ease-out active:opacity-80";

// Panel de la videollamada: video remoto, vista previa propia, calidad y controles.
export default function CallPanel({ call }) {
  const { t } = useI18n();
  const remote = useStreamVideo(call.remoteStream);
  const local = useStreamVideo(call.localStream);

  return (
    <section
      aria-label={t("call.panel")}
      className="flex flex-col gap-3 rounded-card bg-surface p-3 shadow-card"
    >
      <div className="relative overflow-hidden rounded-card bg-text">
        <video
          ref={remote.ref}
          data-testid="remote-video"
          autoPlay
          playsInline
          className="aspect-video w-full object-cover"
        >
          <track kind="captions" />
        </video>
        <video
          ref={local.ref}
          data-testid="local-video"
          autoPlay
          playsInline
          muted
          className="absolute right-2 bottom-2 aspect-video w-1/3 rounded-input border border-surface object-cover"
        />
        <span
          data-testid="call-quality"
          className="absolute top-2 left-2 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-text"
        >
          {tierById(call.tierId).label}
        </span>
        {call.status === "connecting" && (
          <p role="status" className="absolute inset-x-0 top-1/2 text-center text-on-primary">
            {t("call.connecting")}
          </p>
        )}
      </div>
      {remote.blocked && (
        <button
          type="button"
          onClick={remote.retry}
          className="min-h-11 rounded-full bg-primary-strong px-4 font-semibold text-on-primary"
        >
          {t("call.tapForAudio")}
        </button>
      )}
      {call.error === "camera_unavailable" && (
        <p role="status" className="text-sm text-text-muted">
          {t("call.errors.camera_unavailable")}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          aria-pressed={call.cameraOn}
          onClick={call.toggleCamera}
          className={`${control} ${call.cameraOn ? "border-primary text-primary" : "border-border text-text-muted"}`}
        >
          {t("call.camera")}
        </button>
        <button
          type="button"
          aria-pressed={call.micOn}
          onClick={call.toggleMic}
          className={`${control} ${call.micOn ? "border-primary text-primary" : "border-border text-text-muted"}`}
        >
          {t("call.mic")}
        </button>
        <button
          type="button"
          onClick={call.hangup}
          className={`${control} border-danger bg-danger text-on-primary`}
        >
          {t("call.hangup")}
        </button>
      </div>
    </section>
  );
}
