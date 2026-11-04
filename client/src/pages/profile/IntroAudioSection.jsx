import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { formatClock } from "../../components/Countdown.jsx";
import IntroAudioPlayer from "../../components/IntroAudioPlayer.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { useAudioRecorder } from "../../lib/useAudioRecorder.js";

// Tope del audio (el servidor también lo valida: config.uploads.maxIntroMs).
const MAX_INTRO_MS = 30 * 1000;

// "0:12" en lugar de "00:12": el audio nunca pasa de un minuto.
const clock = (seconds) => formatClock(seconds).replace(/^0/, "");

// Audio de presentación opcional: se graba con el micrófono, se escucha, se regraba o se borra.
// Lo escuchan en Descubrir y en el perfil de amigo. `inline`: sin tarjeta, debajo de los avatares
// en editar perfil (ventana en escritorio, formulario en celular), con el contador a la vista.
export default function IntroAudioSection({ user, inline = false }) {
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
      data-testid="intro-audio-section"
      className={
        inline
          ? "mt-5 flex flex-col gap-1.5 border-t border-border pt-5 short:mt-3 short:gap-1 short:pt-3"
          : "flex flex-col gap-3.5 rounded-card border border-border bg-raised p-5 shadow-soft"
      }
    >
      {inline ? (
        <h3 className="font-display text-lg font-extrabold">{t("introAudio.title")}</h3>
      ) : (
        <h2 className="tm-section">{t("introAudio.title")}</h2>
      )}
      <p className={`text-sm font-medium ${inline ? "text-text-muted short:text-xs" : ""}`}>
        {t("introAudio.help")}
      </p>
      {user.introAudioMs && !recorder.recording && !inline && (
        <IntroAudioPlayer
          key={version}
          userId={user.id}
          durationMs={user.introAudioMs}
          name={user.displayName}
        />
      )}
      {inline && user.introAudioMs && !recorder.recording && recorder.mimeType ? (
        // En la ventana de editar perfil, con audio ya grabado: el reproductor y, al lado, dos
        // botones redondos (volver a grabar y borrar) para que todo entre sin cortarse.
        <div className="mt-3 flex flex-wrap items-center gap-2 short:mt-1.5 short:gap-x-2 short:gap-y-1">
          <IntroAudioPlayer
            key={version}
            inRow
            userId={user.id}
            durationMs={user.introAudioMs}
            name={user.displayName}
          />
          <button
            type="button"
            disabled={busy}
            onClick={record}
            aria-label={t("introAudio.rerecord")}
            title={t("introAudio.rerecord")}
            className="tm-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-outline"
          >
            <span aria-hidden="true" className="h-3 w-3 rounded-full bg-danger" />
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => remove.mutate()}
            aria-label={t("introAudio.delete")}
            title={t("introAudio.delete")}
            className="tm-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-outline"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
            </svg>
          </button>
          {save.isPending && (
            <span role="status" className="font-semibold">
              {t("voice.uploading")}
            </span>
          )}
        </div>
      ) : !recorder.mimeType ? (
        <p className="text-sm font-semibold">{t("voice.unsupported")}</p>
      ) : (
        <div
          className={`flex flex-wrap items-center gap-2.5 ${inline ? "mt-3 lg:flex-nowrap short:mt-2.5" : ""}`}
        >
          <button
            type="button"
            disabled={busy}
            aria-pressed={recorder.recording}
            onClick={recorder.recording ? recorder.stop : record}
            className={`tm-btn ${
              recorder.recording
                ? "bg-danger text-on-primary"
                : inline
                  ? "min-h-11 gap-2 border-2 border-outline px-4 text-base whitespace-nowrap"
                  : "bg-primary-strong text-on-primary"
            }`}
          >
            {inline && !recorder.recording && (
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-danger" />
            )}
            {recorder.recording
              ? t("introAudio.stop")
              : t(user.introAudioMs ? "introAudio.rerecord" : "introAudio.record")}
          </button>
          {user.introAudioMs && !recorder.recording && (
            <button
              type="button"
              disabled={busy}
              onClick={() => remove.mutate()}
              className="tm-btn border-2 border-outline"
            >
              {t("introAudio.delete")}
            </button>
          )}
          {(recorder.recording || (inline && !user.introAudioMs)) && (
            <span
              role={recorder.recording ? "status" : undefined}
              className={`shrink-0 font-semibold tabular-nums ${inline ? "text-sm" : ""} ${recorder.recording ? "" : "text-text-muted"}`}
            >
              {clock(Math.floor(recorder.elapsedMs / 1000))} / {clock(MAX_INTRO_MS / 1000)}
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
