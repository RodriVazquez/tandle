import { useEffect, useState } from "react";
import { serverNow } from "../../lib/socket.js";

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

// Clave del aviso que corresponde ahora (sólo con la llamada cerrada), o null.
export function callNoticeKey(call) {
  if (call.status !== "idle") {
    return null;
  }
  return NOTICE_KEYS[call.endedReason] ?? (call.error ? NOTICE_KEYS[call.error] : null);
}

// Avisos de la videollamada ("La videollamada finalizó", "Rechazó la videollamada"…) para mostrar en
// el chat como mensajes del sistema, centrados. Cada uno guarda la hora (del servidor) en que pasó,
// así queda en su lugar de la conversación aunque después lleguen más mensajes. Viven mientras la
// pantalla esté abierta: no se guardan en el servidor.
export function useCallNotices(call) {
  const [notices, setNotices] = useState([]);
  const key = callNoticeKey(call);
  useEffect(() => {
    if (key) {
      const at = serverNow();
      setNotices((list) => [...list, { id: `call-${at}`, at, key }]);
    }
  }, [key]);
  return notices;
}
