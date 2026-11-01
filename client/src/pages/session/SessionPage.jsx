import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router";
import Countdown from "../../components/Countdown.jsx";
import { CHARACTERS, characterImage } from "../../components/characters.js";
import SafetyMenu from "../../components/SafetyMenu.jsx";
import TopBar from "../../components/topbar/TopBar.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import ExtendModal from "./ExtendModal.jsx";
import LeaveDialog from "./LeaveDialog.jsx";
import SessionChat from "./SessionChat.jsx";
import SessionFriends from "./SessionFriends.jsx";
import SessionHeader from "./SessionHeader.jsx";
import SuggestionCard from "./SuggestionCard.jsx";
import { useSession } from "./useSession.js";
import VideoCallSection from "./VideoCallSection.jsx";
import VoiceRecorder from "./VoiceRecorder.jsx";

export const route = { path: "/sesion/:id", layout: "bare", guard: "onboarded" };

const shell = "mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-4 bg-bg px-5 text-text";
const backLink = "tm-btn bg-primary-strong text-on-primary";

function Ended({ reason }) {
  const { t } = useI18n();
  return (
    <main className={`${shell} justify-center`}>
      <div
        data-testid="session-ended"
        data-reason={reason}
        className="tm-card flex min-h-80 flex-col gap-3 bg-sky p-6"
      >
        <img
          src={CHARACTERS.ceri}
          alt=""
          className="pointer-events-none absolute -right-6 -bottom-8 w-44 -rotate-6"
        />
        <h1 className="relative font-display text-mid font-extrabold">{t("session.endedTitle")}</h1>
        <p className="relative max-w-56 text-lg font-semibold">
          {t(`session.ended.${reason ?? "completed"}`)}
        </p>
        <Link to="/amigos" className="tm-btn relative mt-auto w-fit bg-ink text-cream">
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
      <h1 className="tm-title">{t("session.joinError")}</h1>
      <Link to="/amigos" className={backLink}>
        {t("session.backToFriends")}
      </Link>
    </main>
  );
}

export default function SessionPage() {
  const { t, lang } = useI18n();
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
        <h1 className="tm-title">{t("session.title")}</h1>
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
  const partner = friends.data?.find((friend) => friend.userId === partnerId);
  const partnerName = partner?.displayName ?? t("safety.partner");
  const language =
    state.session.phase === 1 ? state.session.firstLanguage : state.session.secondLanguage;
  const languageInfo = catalog.data?.languages.find((item) => item.code === language);
  // En español los idiomas van en minúscula dentro de una frase ("Escribe en español…").
  const languageName =
    lang === "en" ? languageInfo?.nameEn : languageInfo?.nameEs?.toLocaleLowerCase("es");

  const isHelper = state.session.helperId === me?.id;

  // Celular: una sola columna (encabezado, sugerencia, chat). Tablet: charla y sugerencias.
  // Escritorio: además, tus amigos a la izquierda. El bloque de la charla es `contents` en celular
  // para que la sugerencia quede entre el encabezado y el chat (con `order`).
  return (
    <div className="min-h-dvh bg-bg text-text">
      <TopBar />
      <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-4 px-5 md:grid md:h-[calc(100dvh-4.5rem)] md:min-h-0 md:max-w-350 md:grid-cols-[minmax(0,1fr)_20rem] md:grid-rows-[auto_minmax(0,1fr)] md:gap-6 md:px-6 md:py-6 lg:grid-cols-[17.5rem_minmax(0,1fr)_21rem] lg:px-8">
        <nav
          aria-label={t("session.breadcrumb")}
          className="hidden text-sm font-bold text-text-muted md:col-span-full md:block"
        >
          <Link to="/amigos" className="hover:text-text">
            {t("nav.friends")}
          </Link>
          <span aria-hidden="true"> › </span>
          <span className="text-text">{t("session.with", { name: partnerName })}</span>
        </nav>
        <div className="hidden lg:block">
          <SessionFriends
            friends={friends.data ?? []}
            catalog={catalog.data}
            partnerId={partnerId}
          />
        </div>
        <div className="contents md:flex md:min-h-0 md:flex-col md:gap-4 md:overflow-hidden md:rounded-card md:bg-raised md:shadow-soft">
          <div className="order-1">
            <SessionHeader
              session={state.session}
              catalog={catalog.data}
              isHelper={isHelper}
              partnerName={partnerName}
              onLeave={() => setConfirmingLeave(true)}
              actions={<SafetyMenu userId={partnerId} name={partnerName} sessionId={sessionId} />}
            />
          </div>
          <div className="order-3 flex min-h-0 flex-1 flex-col gap-4 md:px-6">
            <VideoCallSection sessionId={sessionId} />
            {partnerAway && (
              <p
                data-testid="partner-disconnected"
                role="status"
                className="rounded-tile border-2 border-terracotta bg-surface p-4 text-sm font-semibold"
              >
                {t("session.partnerAway")}{" "}
                <Countdown deadline={partnerAway.graceEndsAt} className="font-semibold" />
              </p>
            )}
            <SessionChat
              messages={state.messages}
              meId={me?.id}
              onSend={send}
              partnerAvatar={
                partner && !partner.hasPhoto ? characterImage(partner.avatarPreset) : null
              }
              languageName={languageName}
            />
            {state.session.extended && <VoiceRecorder sessionId={sessionId} onSent={addMessage} />}
          </div>
        </div>
        <aside className="order-2 md:min-h-0 md:overflow-y-auto">
          <SuggestionCard sessionId={sessionId} isHelper={isHelper} onSend={send} />
        </aside>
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
    </div>
  );
}
