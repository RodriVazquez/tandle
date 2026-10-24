import { useId } from "react";
import Countdown from "../../components/Countdown.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { useDialogFocus } from "../../lib/useDialogFocus.js";

// Propuesta de extensión al llegar el fin: si los dos eligen "Extender" la sesión sigue sin límite.
// Escape equivale a "Terminar".
export default function ExtendModal({ deadline, accepted, onRespond }) {
  const { t } = useI18n();
  const titleId = useId();
  const dialog = useDialogFocus(() => onRespond(false));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-text/50 px-4">
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={dialog.onKeyDown}
        className="flex w-full max-w-[400px] flex-col gap-4 rounded-card bg-surface p-6 text-center shadow-modal"
      >
        <h2 id={titleId} className="text-xl font-bold">
          {t("extension.title")}
        </h2>
        <p className="text-text-muted">{t("extension.body")}</p>
        <p className="text-text-muted">
          {t("extension.timeLeft")}{" "}
          <Countdown deadline={deadline} className="font-semibold text-text" />
        </p>
        {accepted ? (
          <p role="status" className="font-semibold">
            {t("extension.waiting")}
          </p>
        ) : (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => onRespond(false)}
              className="min-h-11 flex-1 rounded-full border border-border px-5 font-semibold"
            >
              {t("extension.end")}
            </button>
            <button
              type="button"
              onClick={() => onRespond(true)}
              className="min-h-11 flex-1 rounded-full bg-primary-strong px-5 font-semibold text-on-primary"
            >
              {t("extension.extend")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
