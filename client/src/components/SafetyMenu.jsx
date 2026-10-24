import { useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useI18n } from "../i18n/index.jsx";
import { api } from "../lib/api.js";
import { emitWithAck } from "../lib/socket.js";
import { useDialogFocus } from "../lib/useDialogFocus.js";
import ReportDialog from "./ReportDialog.jsx";

function BlockConfirm({ name, onConfirm, onCancel }) {
  const { t } = useI18n();
  const titleId = useId();
  const dialog = useDialogFocus(onCancel);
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
          {t("safety.blockTitle", { name })}
        </h2>
        <p className="text-text-muted">{t("safety.blockBody")}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 flex-1 rounded-full border border-border px-4 font-semibold"
          >
            {t("call.cancel")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-11 flex-1 rounded-full bg-danger px-4 font-semibold text-on-primary"
          >
            {t("safety.block")}
          </button>
        </div>
      </div>
    </div>
  );
}

// Menú "Opciones" con dejar de ser amigos, bloquear y reportar. Si `sessionId` viene, tras
// bloquear o reportar se sale de la sesión: nadie sigue practicando con alguien que bloqueó.
// `onFriendshipEnded` corre después de un unmatch o un bloqueo (por ejemplo, para navegar).
export default function SafetyMenu({ userId, name, sessionId, onFriendshipEnded }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState(null); // "block" | "report"
  const [error, setError] = useState(false);

  async function leaveSession() {
    if (sessionId) {
      await emitWithAck("session:leave", { sessionId });
    }
  }

  async function run(action) {
    setError(false);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: ["friends"] });
      return true;
    } catch {
      setError(true);
      return false;
    }
  }

  async function unfriend() {
    setOpen(false);
    if (await run(() => api.del(`/api/friends/${userId}`))) {
      onFriendshipEnded?.();
    }
  }

  async function block() {
    setDialog(null);
    if (await run(() => api.post(`/api/blocks/${userId}`))) {
      await leaveSession();
      onFriendshipEnded?.();
    }
  }

  function choose(next) {
    setOpen(false);
    setDialog(next);
  }

  const item = "flex min-h-11 w-full items-center px-4 text-left hover:bg-bg focus-visible:bg-bg";

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
        className="min-h-11 rounded-full border border-border px-4 font-semibold"
      >
        {t("safety.options")}
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
          className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-card border border-border bg-surface py-1 shadow-modal"
        >
          <button type="button" role="menuitem" onClick={unfriend} className={item}>
            {t("safety.unfriend")}
          </button>
          <button type="button" role="menuitem" onClick={() => choose("block")} className={item}>
            {t("safety.block")}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => choose("report")}
            className={`${item} text-danger`}
          >
            {t("safety.report")}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {t("common.error")}
        </p>
      )}
      {dialog === "block" && (
        <BlockConfirm name={name} onConfirm={block} onCancel={() => setDialog(null)} />
      )}
      {dialog === "report" && (
        <ReportDialog
          userId={userId}
          name={name}
          onReported={async () => {
            await queryClient.invalidateQueries({ queryKey: ["friends"] });
            await leaveSession();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
