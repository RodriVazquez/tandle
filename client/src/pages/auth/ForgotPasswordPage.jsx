import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

export const route = { path: "/olvide", layout: "bare", guard: "public" };

const input =
  "min-h-11 w-full rounded-input border border-border bg-surface px-3 text-text focus:border-primary";

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");

  // El servidor responde 202 exista o no el email: la pantalla tampoco lo revela.
  const forgot = useMutation({
    mutationFn: (body) => api.post("/api/auth/forgot-password", body),
  });

  function handleSubmit(event) {
    event.preventDefault();
    forgot.mutate({ email });
  }

  let errorKey = null;
  if (forgot.error) {
    const codes = {
      RATE_LIMITED: "auth.rateLimited",
      VALIDATION_ERROR: "auth.register.errors.email",
    };
    errorKey = codes[forgot.error.code] ?? "common.error";
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-6 px-4">
      <h1 className="text-2xl font-bold">{t("auth.reset.forgotTitle")}</h1>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col gap-1">
          <label htmlFor="forgot-email" className="font-semibold">
            {t("auth.login.email")}
          </label>
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            required
            className={input}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        {forgot.isSuccess && (
          <p role="status" className="text-success">
            {t("auth.reset.sent")}
          </p>
        )}
        {errorKey && (
          <p role="alert" className="text-danger">
            {t(errorKey)}
          </p>
        )}
        <button
          type="submit"
          disabled={forgot.isPending}
          className="min-h-11 rounded-full bg-primary-strong px-6 font-semibold text-on-primary transition-opacity duration-150 ease-out active:opacity-80 disabled:opacity-60"
        >
          {t("auth.reset.send")}
        </button>
      </form>
      <Link to="/entrar" className="inline-flex min-h-11 items-center text-primary underline">
        {t("auth.reset.backToLogin")}
      </Link>
    </main>
  );
}
