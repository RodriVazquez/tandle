import { useId, useState } from "react";
import { useI18n } from "../i18n/index.jsx";
import { api } from "../lib/api.js";
import { useDialogFocus } from "../lib/useDialogFocus.js";

const REASONS = [
  "spam",
  "harassment",
  "inappropriate",
  "underage",
  "recorded_without_consent",
  "other",
];
const MAX_DETAILS = 500;

// Diálogo de reporte: motivo obligatorio y detalles opcionales. `onReported` corre al confirmar.
export default function ReportDialog({ userId, name, onReported, onClose }) {
  const { t } = useI18n();
  const titleId = useId();
  const reasonLabelId = useId();
  const dialog = useDialogFocus(onClose);
  const [reason, setReason] = useState(null);
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!reason) {
      return;
    }
    setSending(true);
    setError(false);
    try {
      await api.post("/api/reports", {
        reportedId: userId,
        reason,
        ...(details.trim() ? { details: details.trim() } : {}),
      });
      setDone(true);
      await onReported?.();
    } catch {
      setError(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-text/50 px-4">
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={dialog.onKeyDown}
        className="flex max-h-[90dvh] w-full max-w-[400px] flex-col gap-4 overflow-y-auto rounded-card bg-surface p-6 shadow-modal"
      >
        <h2 id={titleId} className="text-xl font-bold">
          {t("safety.reportTitle", { name })}
        </h2>
        {done ? (
          <>
            <p role="status">{t("safety.reportThanks")}</p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-full bg-primary-strong px-5 font-semibold text-on-primary"
            >
              {t("safety.close")}
            </button>
          </>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span id={reasonLabelId} className="font-semibold">
                {t("safety.reason")}
              </span>
              <div
                role="radiogroup"
                aria-labelledby={reasonLabelId}
                className="flex flex-col gap-1"
              >
                {REASONS.map((value) => (
                  <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3">
                    <input
                      type="radio"
                      name="report-reason"
                      value={value}
                      checked={reason === value}
                      onChange={() => setReason(value)}
                      className="h-5 w-5 accent-primary"
                    />
                    {t(`safety.reasons.${value}`)}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="report-details" className="font-semibold">
                {t("safety.details")}
              </label>
              <textarea
                id="report-details"
                rows={3}
                maxLength={MAX_DETAILS}
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                className="w-full rounded-input border border-border bg-surface p-3 text-text focus:border-primary"
              />
              <p className="text-right text-sm text-text-muted">
                {details.length}/{MAX_DETAILS}
              </p>
            </div>
            {error && (
              <p role="alert" className="text-danger">
                {t("common.error")}
              </p>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 flex-1 rounded-full border border-border px-4 font-semibold"
              >
                {t("call.cancel")}
              </button>
              <button
                type="submit"
                disabled={!reason || sending}
                className="min-h-11 flex-1 rounded-full bg-danger px-4 font-semibold text-on-primary disabled:opacity-50"
              >
                {t("safety.sendReport")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
