import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";

export const route = { path: "/verifica-tu-email", layout: "bare", guard: "auth" };

const pill =
  "min-h-11 rounded-full px-6 font-semibold transition-opacity duration-150 ease-out active:opacity-80 disabled:opacity-60";

export default function CheckEmailPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useMe();

  const resend = useMutation({
    mutationFn: () => api.post("/api/auth/resend-verification"),
  });

  const logout = useMutation({
    mutationFn: () => api.post("/api/auth/logout"),
    onSuccess: () => {
      queryClient.setQueryData(["me"], null);
      navigate("/entrar", { replace: true });
    },
  });

  let resendMessage = null;
  if (resend.isSuccess) {
    resendMessage = { role: "status", className: "text-success", key: "auth.verify.resent" };
  } else if (resend.error) {
    const key = resend.error.code === "RATE_LIMITED" ? "auth.rateLimited" : "common.error";
    resendMessage = { role: "alert", className: "text-danger", key };
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-6 px-4">
      <h1 className="text-2xl font-bold">{t("auth.verify.checkTitle")}</h1>
      <p className="text-text-muted">{t("auth.verify.checkBody", { email: user?.email ?? "" })}</p>
      {resendMessage && (
        <p role={resendMessage.role} className={resendMessage.className}>
          {t(resendMessage.key)}
        </p>
      )}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          disabled={resend.isPending}
          onClick={() => resend.mutate()}
          className={`${pill} bg-primary-strong text-on-primary`}
        >
          {t("auth.verify.resend")}
        </button>
        <button
          type="button"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
          className={`${pill} border border-border text-text`}
        >
          {t("auth.logout")}
        </button>
      </div>
    </main>
  );
}
