import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { useVideoCall } from "../../call/useVideoCall.js";
import { CHARACTERS } from "../../components/characters.js";
import TopBar from "../../components/topbar/TopBar.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import { socket } from "../../lib/socket.js";
import { useMediaQuery } from "../../lib/useMediaQuery.js";
import { useCallNotices } from "./callNotices.js";
import ExtendModal from "./ExtendModal.jsx";
import LeaveDialog from "./LeaveDialog.jsx";
import SessionDesktop from "./SessionDesktop.jsx";
import SessionMobile from "./SessionMobile.jsx";
import { useCallIdeas } from "./useCallIdeas.js";
import { useSession } from "./useSession.js";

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
  const desktop = useMediaQuery("(min-width: 1024px)");
  // La videollamada vive acá, no dentro de la vista de celular o de escritorio: así no se corta si
  // la pantalla cambia de tamaño (girar la tablet, achicar la ventana) a mitad de la llamada.
  const call = useVideoCall({ sessionId, socket });
  const onIdeaShown = useCallIdeas(call, send);
  // Avisos de la llamada ("La videollamada finalizó"…) que se muestran dentro del chat.
  const callNotices = useCallNotices(call);
  // Si la sesión termina con la llamada abierta, se corta también acá.
  useEffect(() => {
    if (ended && call.status !== "idle") {
      call.hangup();
    }
  }, [ended, call]);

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

  const dialogs = (
    <>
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
    </>
  );

  const viewProps = {
    sessionId,
    state,
    meId: me?.id,
    catalog: catalog.data,
    partner,
    partnerId,
    partnerName,
    isHelper,
    languageName,
    partnerAway,
    onLeave: () => setConfirmingLeave(true),
    onSend: send,
    onVoiceSent: addMessage,
    call,
    onIdeaShown,
    callNotices,
  };

  // Escritorio: tarjeta del chat con el compañero a la izquierda e ideas a la derecha.
  if (desktop) {
    return (
      <div className="min-h-dvh bg-bg text-text">
        <TopBar />
        <main className="mx-auto h-[calc(100dvh-4.5rem-1px)] w-full max-w-350 px-8 py-6">
          <SessionDesktop {...viewProps} />
          {dialogs}
        </main>
      </div>
    );
  }

  // Celular y tablet: el compañero arriba, la franja del idioma y el chat a todo el alto.
  // Fondo blanco también a los costados en tablet (modo claro), igual que el chat.
  return (
    <div className="min-h-dvh bg-raised dark:bg-bg">
      <SessionMobile {...viewProps} />
      {dialogs}
    </div>
  );
}
