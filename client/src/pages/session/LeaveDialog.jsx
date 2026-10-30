import { useId } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { useDialogFocus } from "../../lib/useDialogFocus.js";

// Confirmación antes de salir: salir termina la sesión para los dos.
export default function LeaveDialog({ onConfirm, onCancel }) {
  const { t } = useI18n();
  const titleId = useId();
  const dialog = useDialogFocus(onCancel);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim px-4">
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={dialog.onKeyDown}
        className="flex w-full max-w-[400px] flex-col gap-4 rounded-card bg-surface p-6 shadow-modal"
      >
        <h2 id={titleId} className="tm-section">
          {t("session.leaveTitle")}
        </h2>
        <p className="text-text-muted">{t("session.leaveBody")}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="tm-btn flex-1 border-2 border-outline"
          >
            {t("session.stay")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="tm-btn flex-1 bg-danger text-on-primary"
          >
            {t("session.confirmLeave")}
          </button>
        </div>
      </div>
    </div>
  );
}
