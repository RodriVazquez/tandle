import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router";
import { formatClock } from "../../components/Countdown.jsx";
import IntroAudioPlayer from "../../components/IntroAudioPlayer.jsx";
import SafetyMenu from "../../components/SafetyMenu.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";

export const route = { path: "/amigos/:userId", layout: "app", guard: "onboarded" };

const LOCALES = { es: "es-AR", en: "en-US" };

// Una sesión pasada, en sólo lectura: una conversación nueva siempre empieza con una invitación.
function PastSession({ session, meId }) {
  const { t, lang } = useI18n();
  const date = new Date(session.startedAt).toLocaleString(LOCALES[lang], {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return (
    <li className="flex flex-col gap-3 rounded-tile bg-surface p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-semibold">{date}</h2>
        <p className="text-sm text-text-muted">
          {t("history.duration")}{" "}
          <span className="font-semibold tabular-nums text-text">
            {formatClock(session.durationSec)}
          </span>
        </p>
      </div>
      {session.messages.length === 0 ? (
        <p className="text-sm text-text-muted">{t("history.noMessages")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {session.messages.map((message) => {
            const mine = message.senderId === meId;
            return (
              <li
                key={message.id}
                data-testid="message"
                data-kind={message.kind}
                className={`max-w-[80%] rounded-card px-4 py-2 ${
                  mine
                    ? "self-end bg-accent text-on-accent"
                    : "self-start border border-border bg-bg text-text"
                }`}
              >
                <p className="text-xs opacity-80">{message.senderName}</p>
                <p className="whitespace-pre-wrap break-words">{message.body}</p>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

export default function FriendProfilePage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const userId = Number(useParams().userId);
  const me = useMe().data;
  // El nombre sale de la lista de amigos (suele estar en caché si se llegó desde /amigos).
  const friends = useQuery({ queryKey: ["friends"], queryFn: () => api.get("/api/friends") });
  const history = useQuery({
    queryKey: ["friend-history", userId],
    queryFn: () => api.get(`/api/friends/${userId}/sessions`),
  });
  const friend = friends.data?.find((item) => item.userId === userId);

  return (
    <div className="flex flex-col gap-4">
      <Link
        to="/amigos"
        className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
      >
        {t("history.back")}
      </Link>
      <div className="flex items-start justify-between gap-3">
        <h1 className="tm-title">{friend?.displayName ?? t("history.title")}</h1>
        <SafetyMenu
          userId={userId}
          name={friend?.displayName ?? t("history.title")}
          onFriendshipEnded={() => navigate("/amigos", { replace: true })}
        />
      </div>
      {friend?.introAudioMs && (
        <IntroAudioPlayer
          userId={userId}
          durationMs={friend.introAudioMs}
          name={friend.displayName}
        />
      )}
      <h2 className="text-lg font-semibold text-text-muted">{t("history.sessions")}</h2>
      {history.isPending && (
        <ul role="status" aria-label={t("common.loading")} className="flex flex-col gap-2">
          {[0, 1].map((key) => (
            <li key={key} className="h-32 animate-pulse rounded-card bg-surface" />
          ))}
        </ul>
      )}
      {history.isError && (
        <div className="flex flex-col gap-3 rounded-tile bg-surface p-5">
          <p role="alert" className="text-danger">
            {t("common.error")}
          </p>
          <button
            type="button"
            onClick={() => history.refetch()}
            className="tm-btn border-2 border-outline"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {history.data?.length === 0 && (
        <p className="rounded-tile bg-surface p-5">{t("history.empty")}</p>
      )}
      {history.data?.length > 0 && (
        <ul className="flex flex-col gap-3">
          {history.data.map((session) => (
            <PastSession key={session.id} session={session} meId={me?.id} />
          ))}
        </ul>
      )}
    </div>
  );
}
