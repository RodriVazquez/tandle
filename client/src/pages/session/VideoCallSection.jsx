import { useState } from "react";
import { useVideoCall } from "../../call/useVideoCall.js";
import { useI18n } from "../../i18n/index.jsx";
import { socket } from "../../lib/socket.js";
import CallNoticeDialog from "./CallNoticeDialog.jsx";
import CallPanel from "./CallPanel.jsx";

// Motivo de fin (o error del ack) → clave del aviso que se muestra.
const NOTICE_KEYS = {
  rejected: "call.status.rejected",
  expired: "call.status.expired",
  cancelled: "call.status.cancelled",
  failed: "call.status.failed",
  hangup: "call.status.ended",
  session_ended: "call.status.ended",
  disconnected: "call.status.ended",
  reported: "call.status.ended",
  CALL_RATE_LIMITED: "call.errors.CALL_RATE_LIMITED",
  CALL_BUSY: "call.errors.CALL_BUSY",
  mic_unavailable: "call.errors.mic_unavailable",
};

// Videollamada dentro de la sesión: botón, aviso obligatorio, llamada saliente y panel.
export default function VideoCallSection({ sessionId }) {
  const { t } = useI18n();
  const call = useVideoCall({ sessionId, socket });
  const [confirmingCall, setConfirmingCall] = useState(false);

  async function acceptAndCall() {
    setConfirmingCall(false);
    await call.propose();
  }

  const inCall = call.status === "connecting" || call.status === "active";
  const noticeKey =
    call.status === "idle" &&
    (NOTICE_KEYS[call.endedReason] ?? (call.error ? NOTICE_KEYS[call.error] : null));

  return (
    <>
      {inCall && <CallPanel call={call} />}
      {call.status === "idle" && (
        <button
          type="button"
          onClick={() => setConfirmingCall(true)}
          className="min-h-11 self-start rounded-full border border-primary px-5 font-semibold text-primary"
        >
          {t("call.start")}
        </button>
      )}
      {call.status === "outgoing" && (
        <div className="flex items-center gap-3" role="status">
          <span>{t("call.calling")}</span>
          <button
            type="button"
            onClick={call.cancel}
            className="min-h-11 rounded-full border border-border px-5 font-semibold"
          >
            {t("call.cancel")}
          </button>
        </div>
      )}
      {noticeKey && (
        <p role="status" className="text-sm text-text-muted">
          {t(noticeKey)}
        </p>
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
