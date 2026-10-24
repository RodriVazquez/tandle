import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useNavigate } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { useDialogFocus } from "../../lib/useDialogFocus.js";

// Borrar la cuenta pide la contraseña; al terminar se vacía la caché y se vuelve al inicio.
export default function DeleteAccountDialog({ onClose }) {
  const { t } = useI18n();
  const titleId = useId();
  const dialog = useDialogFocus(onClose);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const remove = useMutation({
    mutationFn: () => api.del("/api/me", { password }),
    onSuccess: () => {
      queryClient.clear();
      navigate("/", { replace: true });
    },
  });

  function submit(event) {
    event.preventDefault();
    if (password) {
      remove.mutate();
    }
  }

  const wrongPassword = remove.error?.code === "INVALID_CREDENTIALS";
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
          {t("deleteAccount.title")}
        </h2>
        <p className="text-text-muted">{t("deleteAccount.body")}</p>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="delete-password" className="font-semibold">
              {t("deleteAccount.password")}
            </label>
            <input
              id="delete-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="min-h-11 rounded-input border border-border bg-surface px-3 text-text focus:border-primary"
            />
          </div>
          {remove.error && (
            <p role="alert" className="text-danger">
              {wrongPassword ? t("deleteAccount.wrongPassword") : t("common.error")}
            </p>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 flex-1 rounded-full border border-border px-4 font-semibold"
            >
              {t("deleteAccount.cancel")}
            </button>
            <button
              type="submit"
              disabled={!password || remove.isPending}
              className="min-h-11 flex-1 rounded-full bg-danger px-4 font-semibold text-on-primary disabled:opacity-50"
            >
              {t("deleteAccount.confirm")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
