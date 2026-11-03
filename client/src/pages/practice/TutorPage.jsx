import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import Chevron from "../../components/Chevron.jsx";
import { CHARACTERS } from "../../components/characters.js";
import PageHeader from "../../components/PageHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { useMediaQuery } from "../../lib/useMediaQuery.js";
import TutorChat from "./TutorChat.jsx";
import TutorDesktop from "./TutorDesktop.jsx";

export const route = { path: "/practicar/tutor", layout: "app", guard: "onboarded" };

const STATUS_KEY = ["ai", "status"];
const LOCALES = { es: "es-AR", en: "en-US" };

// Hora local (24 h) en la que se renuevan las sesiones del día.
function resetTime(resetAt, lang) {
  return new Date(resetAt).toLocaleTimeString(LOCALES[lang], {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

export default function TutorPage() {
  const { t, lang } = useI18n();
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: STATUS_KEY, queryFn: () => api.get("/api/ai/status") });
  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [limitResetAt, setLimitResetAt] = useState(null);
  const [errorKey, setErrorKey] = useState(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: STATUS_KEY });
    queryClient.invalidateQueries({ queryKey: ["progress"] });
  };

  function showError(error) {
    if (error.code === "LIMIT_REACHED") {
      setLimitResetAt(error.details?.resetAt ?? status.data?.resetAt);
    } else if (error.code === "AI_SESSION_CLOSED") {
      setSession((current) => current && { ...current, closed: true });
      setErrorKey("tutor.closed");
    } else {
      setErrorKey(error.code === "AI_UNAVAILABLE" ? "tutor.unavailable" : "common.error");
    }
  }

  async function start() {
    setBusy(true);
    setErrorKey(null);
    try {
      const data = await api.post("/api/ai/sessions");
      setSession({ ...data.session, closed: false });
      setMessages([]);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
      refresh();
    }
  }

  async function send(content) {
    setErrorKey(null);
    setMessages((list) => [...list, { id: `u-${list.length}`, role: "user", content }]);
    setTyping(true);
    try {
      const data = await api.post(`/api/ai/sessions/${session.id}/messages`, { content });
      setMessages((list) => [
        ...list,
        { id: `a-${list.length}`, role: "assistant", content: data.reply },
      ]);
      if (data.closed) {
        setSession((current) => ({ ...current, closed: true }));
        setErrorKey("tutor.closed");
        refresh();
      }
      return true;
    } catch (error) {
      showError(error);
      return false;
    } finally {
      setTyping(false);
    }
  }

  async function end() {
    setBusy(true);
    try {
      await api.post(`/api/ai/sessions/${session.id}/end`);
      setSession((current) => ({ ...current, closed: true }));
      setErrorKey("tutor.closed");
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
      refresh();
    }
  }

  const active = session && !session.closed;
  const resetAt = limitResetAt ?? (status.data?.remainingToday === 0 ? status.data.resetAt : null);
  const desktop = useMediaQuery("(min-width: 1024px)");

  // Escritorio: tarjeta grande (o franja + chat con sesión) a la izquierda y "Cómo funciona" a la
  // derecha.
  if (desktop && status.data) {
    return (
      <TutorDesktop
        status={status.data}
        active={active}
        busy={busy}
        resetAt={resetAt}
        resetLabel={resetAt ? resetTime(resetAt, lang) : null}
        errorKey={errorKey}
        messages={messages}
        typing={typing}
        onStart={start}
        onEnd={end}
        onSend={send}
      />
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3.5">
      <PageHeader
        title={t("tutor.title")}
        backTo="/practicar"
        backLabel={t("flashcards.back")}
        streak
      />
      {status.isPending && (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="h-72.5 animate-pulse rounded-card bg-surface"
        />
      )}
      {status.isError && (
        <div className="flex flex-col gap-3 rounded-tile bg-surface p-5">
          <p className="font-semibold text-danger">{t("common.error")}</p>
          <button
            type="button"
            onClick={() => status.refetch()}
            className="tm-btn border-2 border-outline"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {status.data && (
        <section className={`tm-card shrink-0 bg-sky ${active ? "h-72.5" : "min-h-72.5 flex-1"}`}>
          <img
            src={CHARACTERS.eden}
            alt=""
            className={`pointer-events-none absolute -right-8.5 -bottom-16 -rotate-6 ${active ? "w-57.5" : "w-72"}`}
          />
          <div className="absolute top-6 left-6 flex flex-col items-start gap-2.5">
            <h2
              className={`max-w-48 font-display leading-none font-extrabold tracking-tighter ${
                active ? "text-3xl" : "text-card"
              }`}
            >
              {t("tutor.sessionsToday")}
            </h2>
            <p data-testid="tutor-remaining" className="sr-only">
              {t("tutor.today", {
                remaining: status.data.remainingToday,
                limit: status.data.dailyLimit,
              })}
            </p>
            <p aria-hidden="true" className="flex items-center gap-2 font-bold">
              {Array.from({ length: status.data.dailyLimit }, (_, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: un punto por sesión del día.
                  key={i}
                  className={`h-3 w-3 rounded-full border-2 border-ink ${
                    i < status.data.remainingToday ? "bg-ink" : ""
                  }`}
                />
              ))}
              {t("tutor.remainingOf", {
                remaining: status.data.remainingToday,
                limit: status.data.dailyLimit,
              })}
            </p>
          </div>
          <div className="absolute bottom-6 left-6 max-w-50">
            {active && (
              <button
                type="button"
                disabled={busy}
                onClick={end}
                className="tm-btn border-2 border-ink text-ink hover:bg-ink hover:text-cream"
              >
                {t("tutor.end")}
              </button>
            )}
            {!active && resetAt && (
              <p data-testid="tutor-come-back" className="text-lg font-bold">
                {t("tutor.comeBack", { time: resetTime(resetAt, lang) })}
              </p>
            )}
            {!active && !resetAt && (
              <button
                type="button"
                disabled={busy}
                onClick={start}
                className="tm-btn bg-ink text-cream"
              >
                {t("tutor.start")}
                <Chevron />
              </button>
            )}
          </div>
        </section>
      )}
      {errorKey && (
        <p
          role="alert"
          className={
            errorKey === "tutor.closed"
              ? "font-semibold text-text-muted"
              : "font-semibold text-danger"
          }
        >
          {t(errorKey)}
        </p>
      )}
      {!session && (
        <p className="mt-0.5 text-lg leading-snug text-text-muted">{t("tutor.intro")}</p>
      )}
      <TutorChat
        messages={messages}
        typing={typing}
        disabled={!active || typing}
        showInput={Boolean(active)}
        onSend={send}
      />
    </div>
  );
}
