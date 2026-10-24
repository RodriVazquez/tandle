import { useId } from "react";
import Countdown from "../../components/Countdown.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { useDialogFocus } from "../../lib/useDialogFocus.js";

// Aviso obligatorio antes de unirse a una videollamada: nadie entra sin aceptarlo.
// `variant` "caller" (quien llama) o "receiver" (quien recibe, con la cuenta regresiva).
// Escape equivale a Cancelar / Rechazar.
export default function CallNoticeDialog({ variant, callerName, expiresAt, onAccept, onDecline }) {
  const { t } = useI18n();
  const titleId = useId();
  const dialog = useDialogFocus(onDecline);
  const isCaller = variant === "caller";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-text/50 px-4">
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={dialog.onKeyDown}
        className="flex w-full max-w-[400px] flex-col gap-4 rounded-card bg-surface p-6 shadow-modal"
      >
        <h2 id={titleId} className="text-xl font-bold">
          {isCaller ? t("call.startTitle") : t("call.incomingTitle", { name: callerName })}
        </h2>
        <p className="rounded-input border border-danger p-3 font-semibold">{t("call.notice")}</p>
        {!isCaller && expiresAt && (
          <p className="text-sm text-text-muted">
            {t("call.expiresIn")} <Countdown deadline={expiresAt} className="font-semibold" />
          </p>
        )}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onDecline}
            className="min-h-11 flex-1 rounded-full border border-border px-4 font-semibold"
          >
            {isCaller ? t("call.cancel") : t("call.decline")}
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="min-h-11 flex-1 rounded-full bg-primary-strong px-4 font-semibold text-on-primary"
          >
            {isCaller ? t("call.acceptAndCall") : t("call.acceptAndJoin")}
          </button>
        </div>
      </div>
    </div>
  );
}
