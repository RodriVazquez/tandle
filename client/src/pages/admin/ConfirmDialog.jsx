import { useId } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { useDialogFocus } from "../../lib/useDialogFocus.js";

// Confirmación de una acción de moderación (restaurar, suspender o eliminar).
export default function ConfirmDialog({
  title,
  body,
  confirmLabel,
  danger,
  busy,
  error,
  onConfirm,
  onCancel,
}) {
  const { t } = useI18n();
  const titleId = useId();
  const dialog = useDialogFocus(onCancel);
  const confirmClass = danger ? "bg-danger text-on-primary" : "bg-primary-strong text-on-primary";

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
          {title}
        </h2>
        <p className="text-text-muted">{body}</p>
        {error && (
          <p role="alert" className="font-semibold text-danger">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="tm-btn flex-1 border-2 border-outline"
          >
            {t("admin.cancel")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`tm-btn flex-1 ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
