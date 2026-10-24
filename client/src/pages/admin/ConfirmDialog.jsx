import { useId } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { useDialogFocus } from "../../lib/useDialogFocus.js";

// Confirmación de una acción de moderación (restaurar o suspender).
export default function ConfirmDialog({
  title,
  body,
  confirmLabel,
  danger,
  busy,
  onConfirm,
  onCancel,
}) {
  const { t } = useI18n();
  const titleId = useId();
  const dialog = useDialogFocus(onCancel);
  const confirmClass = danger ? "bg-danger text-on-primary" : "bg-primary-strong text-on-primary";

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
          {title}
        </h2>
        <p className="text-text-muted">{body}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 flex-1 rounded-full border border-border px-4 font-semibold"
          >
            {t("admin.cancel")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`min-h-11 flex-1 rounded-full px-4 font-semibold disabled:opacity-50 ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
