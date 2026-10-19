import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

export const route = { path: "/restablecer", layout: "bare", guard: "public" };

const ERROR_KEYS = {
  TOKEN_INVALID: "auth.verify.invalid",
  VALIDATION_ERROR: "auth.register.errors.password",
  RATE_LIMITED: "auth.rateLimited",
};

const input =
  "min-h-11 w-full rounded-input border border-border bg-surface px-3 text-text focus:border-primary";

export default function ResetPasswordPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");

  const reset = useMutation({
    mutationFn: (body) => api.post("/api/auth/reset-password", body),
    onSuccess: () => {
      navigate("/entrar", { replace: true, state: { notice: "auth.reset.done" } });
    },
  });

  function handleSubmit(event) {
    event.preventDefault();
    reset.mutate({ token, password });
  }

  const errorKey = reset.error ? (ERROR_KEYS[reset.error.code] ?? "common.error") : null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-6 px-4">
      <h1 className="text-2xl font-bold">{t("auth.reset.title")}</h1>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col gap-1">
          <label htmlFor="reset-password" className="font-semibold">
            {t("auth.reset.password")}
          </label>
          <input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            className={input}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <p className="text-sm text-text-muted">{t("auth.register.passwordHint")}</p>
        </div>
        {errorKey && (
          <p role="alert" className="text-danger">
            {t(errorKey)}
          </p>
        )}
        <button
          type="submit"
          disabled={reset.isPending}
          className="min-h-11 rounded-full bg-primary-strong px-6 font-semibold text-on-primary transition-opacity duration-150 ease-out active:opacity-80 disabled:opacity-60"
        >
          {t("auth.reset.save")}
        </button>
      </form>
      {reset.error?.code === "TOKEN_INVALID" && (
        <Link to="/olvide" className="inline-flex min-h-11 items-center text-primary underline">
          {t("auth.reset.requestNew")}
        </Link>
      )}
    </main>
  );
}
