import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { formatClock } from "../../components/Countdown.jsx";
import IntroAudioPlayer from "../../components/IntroAudioPlayer.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { useAudioRecorder } from "../../lib/useAudioRecorder.js";

// Tope del audio (el servidor también lo valida: config.uploads.maxIntroMs).
const MAX_INTRO_MS = 30 * 1000;

// Audio de presentación opcional: se graba con el micrófono, se escucha, se regraba o se borra.
// Lo escuchan en Descubrir y en el perfil de amigo.
export default function IntroAudioSection({ user }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  // Cambia con cada audio nuevo: el reproductor se rearma y no queda con el archivo anterior.
  const [version, setVersion] = useState(0);
  const onSaved = (data) => {
    queryClient.setQueryData(["me"], data.user);
    setVersion((value) => value + 1);
  };
  const save = useMutation({
    mutationFn: ({ blob, durationMs }) => {
      const form = new FormData();
      form.append("audio", blob, "presentacion");
      form.append("durationMs", String(durationMs));
      return api.post("/api/me/intro-audio", form);
    },
    onSuccess: onSaved,
  });
  const remove = useMutation({
    mutationFn: () => api.del("/api/me/intro-audio"),
    onSuccess: onSaved,
  });
  const recorder = useAudioRecorder({
    maxMs: MAX_INTRO_MS,
    onRecorded: (blob, durationMs) => save.mutate({ blob, durationMs }),
  });

  const busy = save.isPending || remove.isPending;
  const error = save.error ?? remove.error;
  // Los errores de subida son los mismos que en las notas de voz, salvo el tope de duración.
  let errorKey = null;
  if (recorder.micDenied) {
    errorKey = "voice.errors.MIC_DENIED";
  } else if (error?.code === "VALIDATION_ERROR") {
    errorKey = "introAudio.tooLong";
  } else if (error) {
    errorKey = `voice.errors.${error.code ?? "INTERNAL"}`;
  }

  function record() {
    save.reset();
    remove.reset();
    recorder.start();
  }

  return (
    <section
      data-theme="light"
      data-testid="intro-audio-section"
      className="tm-card flex flex-col gap-3.5 bg-lilac p-5"
    >
      <h2 className="tm-section">{t("introAudio.title")}</h2>
      <p className="text-sm font-medium">{t("introAudio.help")}</p>
      {user.introAudioMs && !recorder.recording && (
        <IntroAudioPlayer
          key={version}
          userId={user.id}
          durationMs={user.introAudioMs}
          name={user.displayName}
        />
      )}
      {!recorder.mimeType ? (
        <p className="text-sm font-semibold">{t("voice.unsupported")}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            aria-pressed={recorder.recording}
            onClick={recorder.recording ? recorder.stop : record}
            className={`tm-btn ${recorder.recording ? "bg-danger text-on-primary" : "bg-ink text-cream"}`}
          >
            {recorder.recording
              ? t("introAudio.stop")
              : t(user.introAudioMs ? "introAudio.rerecord" : "introAudio.record")}
          </button>
          {user.introAudioMs && !recorder.recording && (
            <button
              type="button"
              disabled={busy}
              onClick={() => remove.mutate()}
              className="tm-btn border-2 border-ink"
            >
              {t("introAudio.delete")}
            </button>
          )}
          {recorder.recording && (
            <span role="status" className="font-semibold tabular-nums">
              {formatClock(Math.floor(recorder.elapsedMs / 1000))} /{" "}
              {formatClock(MAX_INTRO_MS / 1000)}
            </span>
          )}
          {save.isPending && (
            <span role="status" className="font-semibold">
              {t("voice.uploading")}
            </span>
          )}
        </div>
      )}
      {errorKey && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {t(errorKey)}
        </p>
      )}
    </section>
  );
}
