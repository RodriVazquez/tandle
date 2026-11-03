import { useEffect } from "react";
import { formatClock } from "../../components/Countdown.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { useMe } from "../../lib/api.js";
import ChatMessage from "../session/ChatMessage.jsx";
import ChatNotice from "../session/ChatNotice.jsx";
import { learnsLanguageOf } from "../session/messageLanguage.js";
import { useTranslations } from "../session/useTranslations.js";

const LOCALES = { es: "es-AR", en: "en-US" };

// Aviso de una videollamada pasada, desde tu lado: quién la rechazó, si nadie respondió, si se
// cortó o si no se pudo conectar.
function callNoticeKey(call, meId) {
  if (call.status === "rejected") {
    return call.proposerId === meId ? "call.status.rejected" : "call.status.rejectedByYou";
  }
  if (call.status === "expired") {
    return "call.status.expired";
  }
  if (call.status === "cancelled") {
    return "call.status.cancelled";
  }
  if (call.endReason === "failed") {
    return "call.status.couldNotConnect";
  }
  return "call.status.ended";
}

// Una sesión pasada, en sólo lectura (una conversación nueva siempre empieza con una invitación):
// fecha y duración arriba y, debajo, la charla igual que en el chat de la sesión: las burbujas (las
// tuyas en lila a la derecha; las del amigo a la izquierda, con su personaje o su foto), cada una con
// su botón para traducir, y los avisos de las videollamadas centrados, en el momento en que pasaron.
// `partnerIsPhoto`: la imagen del amigo es su foto (va recortada en un círculo).
export default function FriendSession({
  session,
  meId,
  partnerName,
  partnerAvatar,
  partnerIsPhoto = false,
}) {
  const { t, lang } = useI18n();
  const { data: me } = useMe();
  const translations = useTranslations(session.id);
  const { closeAll } = translations;
  const date = new Date(session.startedAt).toLocaleString(LOCALES[lang], {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const timeline = [
    ...session.messages.map((message) => ({ message, at: Date.parse(message.createdAt) || 0 })),
    ...(session.calls ?? []).map((call) => ({
      notice: { id: `call-${call.id}`, key: callNoticeKey(call, meId) },
      at: Date.parse(call.at) || 0,
    })),
  ].sort((a, b) => a.at - b.at);

  // Como en el chat: tocar fuera de los botones de traducir oculta las traducciones abiertas.
  useEffect(() => {
    function onPointer(event) {
      if (!event.target.closest?.("[data-translate]")) {
        closeAll();
      }
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [closeAll]);

  return (
    <li className="flex flex-col gap-3 rounded-card bg-surface p-4 md:p-6 dark:bg-tile">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display font-extrabold md:text-lg">{date}</h3>
        <p className="shrink-0 text-sm font-semibold text-text-muted">
          {t("history.duration")}{" "}
          <span className="font-extrabold text-text tabular-nums">
            {formatClock(session.durationSec)}
          </span>
        </p>
      </div>
      {timeline.length === 0 ? (
        <p className="text-text-muted">{t("history.noMessages")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {timeline.map(({ message, notice }, index) =>
            notice ? (
              <ChatNotice key={notice.id} notice={notice} partnerName={partnerName} />
            ) : (
              <ChatMessage
                key={message.id}
                message={message}
                mine={message.senderId === meId}
                showAvatar={timeline[index - 1]?.message?.senderId !== message.senderId}
                partnerAvatar={partnerAvatar}
                partnerIsPhoto={partnerIsPhoto}
                translation={translations.stateOf(message)}
                onTranslate={
                  learnsLanguageOf(session, message, me?.learningLanguage)
                    ? translations.toggle
                    : null
                }
                onSurface
              />
            ),
          )}
        </ul>
      )}
    </li>
  );
}
