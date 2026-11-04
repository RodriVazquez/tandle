import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { useMe } from "../../lib/api.js";
import CallFace from "./CallFace.jsx";

// Conecta un MediaStream a un <video>. Devuelve si el navegador bloqueó la reproducción.
export function useStreamVideo(stream) {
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

// Escenario de la videollamada, igual en celular y escritorio: fondo oscuro, el video del compañero
// a todo el espacio (o, sin cámara, su personaje en un recuadro translúcido), arriba a la derecha tu
// vista previa, y arriba a la izquierda `info` (la tarjeta del celular o la
// píldora de escritorio). Abajo, `children` (botones y sugerencia). `desktop`: vista previa apaisada;
// la vista previa y el personaje se miden con el escenario (cqw/cqh) para no superponerse nunca.
// El menú "…" no va acá: en escritorio está en la tarjeta del chat y en celular se cuelga primero.
// `compact` (celular con el chat abierto): el escenario es más bajo, así que la tarjeta de `info` se
// guarda y la vista previa y el personaje se achican.
export default function CallStage({
  call,
  partner,
  info,
  desktop = false,
  compact = false,
  children,
}) {
  const { t } = useI18n();
  const { data: me } = useMe();
  const remote = useStreamVideo(call.remoteStream);
  const local = useStreamVideo(call.localStream);
  const remoteHasVideo = (call.remoteStream?.getVideoTracks().length ?? 0) > 0;
  const remoteCameraOn = remoteHasVideo && call.remoteCamera !== false;
  const localCameraOn = call.cameraOn && (call.localStream?.getVideoTracks().length ?? 0) > 0;

  return (
    <>
      {/* Sin cámara el video queda invisible pero sigue sonando. */}
      <video
        ref={remote.ref}
        data-testid="remote-video"
        autoPlay
        playsInline
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ease-out ${
          remoteCameraOn ? "opacity-100" : "opacity-0"
        }`}
      >
        <track kind="captions" />
      </video>
      {!remoteCameraOn && (
        <div
          data-testid="call-partner-face"
          className="absolute inset-0 flex animate-page-in flex-col items-center justify-center gap-4 px-8"
        >
          <div
            className={`flex aspect-square items-center justify-center rounded-[22%] border border-cream/12 bg-cream/10 ${
              desktop
                ? "w-[min(30cqw,40cqh,26rem)] p-[4%]"
                : compact
                  ? "w-[min(32vw,8rem)] p-[7%]"
                  : "w-[min(56vw,17rem)] p-[7%]"
            }`}
          >
            <CallFace person={partner && { ...partner, id: partner.userId }} className="w-full" />
          </div>
          {call.status === "connecting" && (
            <p role="status" className="font-bold text-cream/80">
              {t("call.connecting")}
            </p>
          )}
        </div>
      )}

      <div
        className={`relative flex items-start justify-between gap-3 ${
          desktop ? "p-6" : "px-4 pt-[max(1.5rem,env(safe-area-inset-top))]"
        }`}
      >
        <div className="min-w-0 animate-page-in">{compact ? null : info}</div>
        <div className="flex shrink-0 flex-col items-end gap-3">
          <div
            // Celular: arena en modo claro y oscuro. Escritorio: sigue el modo (violeta en oscuro).
            data-theme={desktop ? undefined : "light"}
            className={`relative shrink-0 animate-pop-in overflow-hidden border-4 border-cream bg-surface shadow-lift ${
              desktop
                ? "aspect-[3/2] w-[min(26cqw,36cqh,19rem)] rounded-3xl dark:bg-tile"
                : compact
                  ? "h-24 w-18 rounded-2xl"
                  : "h-32 w-24 rounded-3xl"
            }`}
          >
            <video
              ref={local.ref}
              data-testid="local-video"
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover transition-opacity duration-300 ease-out ${
                localCameraOn ? "opacity-100" : "opacity-0"
              }`}
            />
            {!localCameraOn && (
              <div className="absolute inset-0 flex animate-page-in items-center justify-center p-3">
                <CallFace person={me} className="max-h-full w-full" />
              </div>
            )}
          </div>
        </div>
      </div>

      <div
        className={`relative mt-auto flex flex-col gap-3 ${
          desktop
            ? "p-6 pb-8"
            : compact
              ? "px-4 pb-4"
              : "px-4 pb-[max(1.75rem,env(safe-area-inset-bottom))]"
        }`}
      >
        {remote.blocked && (
          <button
            type="button"
            onClick={remote.retry}
            className="tm-btn animate-pop-in self-center bg-cream text-ink"
          >
            {t("call.tapForAudio")}
          </button>
        )}
        {call.error === "camera_unavailable" && (
          <p
            role="status"
            className="self-center rounded-2xl bg-cream/10 px-3 py-1.5 text-xs font-semibold"
          >
            {t("call.errors.camera_unavailable")}
          </p>
        )}
        {children}
      </div>
    </>
  );
}
