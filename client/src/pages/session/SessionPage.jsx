import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router";
import Countdown from "../../components/Countdown.jsx";
import SafetyMenu from "../../components/SafetyMenu.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import ExtendModal from "./ExtendModal.jsx";
import LeaveDialog from "./LeaveDialog.jsx";
import SessionChat from "./SessionChat.jsx";
import SessionHeader from "./SessionHeader.jsx";
import SuggestionCard from "./SuggestionCard.jsx";
import { useSession } from "./useSession.js";
import VideoCallSection from "./VideoCallSection.jsx";
import VoiceRecorder from "./VoiceRecorder.jsx";

export const route = { path: "/sesion/:id", layout: "bare", guard: "onboarded" };

const shell = "mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-4 px-4 py-4";
const backLink =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-primary-strong px-6 font-semibold text-on-primary";

function Ended({ reason }) {
  const { t } = useI18n();
  return (
    <main className={`${shell} justify-center`}>
      <div
        data-testid="session-ended"
        data-reason={reason}
        className="flex flex-col gap-4 rounded-card bg-surface p-6 text-center shadow-card"
      >
        <h1 className="text-2xl font-bold">{t("session.endedTitle")}</h1>
        <p className="text-text-muted">{t(`session.ended.${reason ?? "completed"}`)}</p>
        <Link to="/amigos" className={backLink}>
          {t("session.backToFriends")}
        </Link>
      </div>
    </main>
  );
}

function JoinError() {
  const { t } = useI18n();
  return (
    <main className={`${shell} justify-center`}>
      <h1 className="text-2xl font-bold">{t("session.joinError")}</h1>
      <Link to="/amigos" className={backLink}>
        {t("session.backToFriends")}
      </Link>
    </main>
  );
}

export default function SessionPage() {
  const { t } = useI18n();
  const sessionId = Number(useParams().id);
  const me = useMe().data;
  const {
    state,
    ended,
    error,
    partnerAway,
    extendPrompt,
    send,
    leave,
    respondExtension,
    addMessage,
  } = useSession(sessionId);
  const [confirmingLeave, setConfirmingLeave] = useState(false);
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });
  const friends = useQuery({ queryKey: ["friends"], queryFn: () => api.get("/api/friends") });

  if (ended) {
    return <Ended reason={ended.reason} />;
  }
  if (error || !Number.isInteger(sessionId)) {
    return <JoinError />;
  }
  if (!state) {
    return (
      <main className={`${shell} justify-center`}>
        <h1 className="text-2xl font-bold">{t("session.title")}</h1>
        <p role="status" className="text-text-muted">
          {t("session.connecting")}
        </p>
      </main>
    );
  }

  async function confirmLeave() {
    setConfirmingLeave(false);
    await leave();
  }

  // El otro participante, para el menú de seguridad (el nombre sale de la lista de amigos).
  const partnerId =
    state.session.inviterId === me?.id ? state.session.inviteeId : state.session.inviterId;
  const partnerName =
    friends.data?.find((friend) => friend.userId === partnerId)?.displayName ?? t("safety.partner");

  return (
    <main className={shell}>
      <SessionHeader
        session={state.session}
        catalog={catalog.data}
        isHelper={state.session.helperId === me?.id}
        onLeave={() => setConfirmingLeave(true)}
        actions={<SafetyMenu userId={partnerId} name={partnerName} sessionId={sessionId} />}
      />
      <SuggestionCard sessionId={sessionId} isHelper={state.session.helperId === me?.id} />
      <VideoCallSection sessionId={sessionId} />
      {partnerAway && (
        <p
          data-testid="partner-disconnected"
          role="status"
          className="rounded-card border border-danger bg-surface p-3 text-sm"
        >
          {t("session.partnerAway")}{" "}
          <Countdown deadline={partnerAway.graceEndsAt} className="font-semibold" />
        </p>
      )}
      <SessionChat messages={state.messages} meId={me?.id} onSend={send} />
      {state.session.extended && <VoiceRecorder sessionId={sessionId} onSent={addMessage} />}
      {confirmingLeave && (
        <LeaveDialog onConfirm={confirmLeave} onCancel={() => setConfirmingLeave(false)} />
      )}
      {extendPrompt && (
        <ExtendModal
          deadline={extendPrompt.deadline}
          accepted={extendPrompt.accepted}
          onRespond={respondExtension}
        />
      )}
    </main>
  );
}
