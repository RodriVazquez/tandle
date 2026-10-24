import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import TutorChat from "./TutorChat.jsx";

export const route = { path: "/practicar/tutor", layout: "app", guard: "onboarded" };

const STATUS_KEY = ["ai", "status"];
const LOCALES = { es: "es-AR", en: "en-US" };
const pill = "min-h-11 rounded-full px-6 font-semibold disabled:opacity-50";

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

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t("tutor.title")}</h1>
      {status.isPending && (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="h-16 animate-pulse rounded-card bg-surface"
        />
      )}
      {status.isError && (
        <div className="flex flex-col gap-3">
          <p className="text-danger">{t("common.error")}</p>
          <button
            type="button"
            onClick={() => status.refetch()}
            className={`${pill} border border-border`}
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {status.data && (
        <section className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-card">
          <p data-testid="tutor-remaining">
            {t("tutor.today", {
              remaining: status.data.remainingToday,
              limit: status.data.dailyLimit,
            })}
          </p>
          {active && (
            <button
              type="button"
              disabled={busy}
              onClick={end}
              className={`${pill} border border-border`}
            >
              {t("tutor.end")}
            </button>
          )}
          {!active && resetAt && (
            <p data-testid="tutor-come-back" className="font-semibold">
              {t("tutor.comeBack", { time: resetTime(resetAt, lang) })}
            </p>
          )}
          {!active && !resetAt && (
            <button
              type="button"
              disabled={busy}
              onClick={start}
              className={`${pill} bg-primary-strong text-on-primary`}
            >
              {t("tutor.start")}
            </button>
          )}
        </section>
      )}
      {errorKey && (
        <p role="alert" className={errorKey === "tutor.closed" ? "text-text-muted" : "text-danger"}>
          {t(errorKey)}
        </p>
      )}
      {!session && <p className="text-text-muted">{t("tutor.intro")}</p>}
      <TutorChat messages={messages} typing={typing} disabled={!active || typing} onSend={send} />
    </div>
  );
}
