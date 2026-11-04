import { useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "../../i18n/index.jsx";
import CallNoticeDialog from "./CallNoticeDialog.jsx";
import CallScreen from "./CallScreen.jsx";

// Videollamada dentro de la sesión: botón, aviso obligatorio y llamada saliente (los avisos de fin
// van al chat, ver callNotices.js). La llamada
// en curso la dibuja CallScreen (celular, a pantalla completa) o SessionCallDesktop (escritorio).
// `compact` (escritorio): el botón es un ícono de cámara en el encabezado, y el panel de la llamada,
// el "Llamando…" y los avisos se dibujan en `panelTarget` (un lugar dentro de la tarjeta del chat).
// `call` es la llamada (useVideoCall), creada en la página de la sesión. `fullscreen` (celular): la
// llamada en curso ocupa toda la pantalla (CallScreen); trae la sesión, el compañero y
// `onIdeaShown`, que anota las sugerencias vistas para guardarlas en el chat al cortar.
export default function VideoCallSection({
  sessionId,
  call,
  partner = null,
  compact = false,
  panelTarget = null,
  fullscreen = null,
}) {
  const { t } = useI18n();
  const [confirmingCall, setConfirmingCall] = useState(false);

  async function acceptAndCall() {
    setConfirmingCall(false);
    await call.propose();
  }

  const inCall = call.status === "connecting" || call.status === "active";

  const live = (
    <>
      {call.status === "outgoing" && (
        <div className="flex items-center gap-3" role="status">
          <span>{t("call.calling")}</span>
          <button type="button" onClick={call.cancel} className="tm-btn border-2 border-outline">
            {t("call.cancel")}
          </button>
        </div>
      )}
    </>
  );

  return (
    <>
      {compact ? (
        <button
          type="button"
          disabled={call.status !== "idle"}
          onClick={() => setConfirmingCall(true)}
          aria-label={t("call.start")}
          title={t("call.start")}
          className="tm-press flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-outline text-text disabled:opacity-45"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5.5 w-5.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="2.5" y="6" width="13" height="12" rx="3" />
            <path d="M15.5 10.5 21.5 7v10l-6-3.5" />
          </svg>
        </button>
      ) : (
        call.status === "idle" && (
          <button
            type="button"
            onClick={() => setConfirmingCall(true)}
            className="tm-btn self-start border border-primary text-primary"
          >
            {t("call.start")}
          </button>
        )
      )}
      {compact ? panelTarget && createPortal(live, panelTarget) : live}
      {inCall &&
        fullscreen &&
        createPortal(
          <CallScreen
            call={call}
            sessionId={sessionId}
            session={fullscreen.session}
            languageName={fullscreen.languageName}
            partner={partner}
            partnerName={fullscreen.partnerName}
            onIdeaShown={fullscreen.onIdeaShown}
            chat={fullscreen.chat}
          />,
          document.body,
        )}
      {confirmingCall && call.status === "idle" && (
        <CallNoticeDialog
          variant="caller"
          onAccept={acceptAndCall}
          onDecline={() => setConfirmingCall(false)}
        />
      )}
      {call.status === "incoming" && call.incoming && (
        <CallNoticeDialog
          variant="receiver"
          callerName={call.incoming.from.displayName}
          expiresAt={call.incoming.expiresAt}
          onAccept={() => call.respond(true)}
          onDecline={() => call.respond(false)}
        />
      )}
    </>
  );
}
