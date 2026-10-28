import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import FieldHint from "../../components/FieldHint.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

export const route = { path: "/restablecer", layout: "bare", guard: "public" };

const ERROR_KEYS = {
  TOKEN_INVALID: "auth.verify.invalid",
  VALIDATION_ERROR: "auth.register.errors.password",
  RATE_LIMITED: "auth.rateLimited",
};

const input = "tm-field w-full border-outline";

export default function ResetPasswordPage() {
  const { t } = useI18n();
  // "Mínimo 8 caracteres" se muestra sólo mientras se escribe la contraseña.
  const [passwordFocused, setPasswordFocused] = useState(false);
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
      <h1 className="tm-title">{t("auth.reset.title")}</h1>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col gap-2.5">
          <label htmlFor="reset-password" className="font-semibold">
            {t("auth.reset.password")}
          </label>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: sólo escucha el foco del campo de adentro. */}
          <div
            onFocus={() => setPasswordFocused(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setPasswordFocused(false);
              }
            }}
          >
            <PasswordInput
              id="reset-password"
              autoComplete="new-password"
              minLength={8}
              required
              className={input}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <FieldHint open={passwordFocused}>{t("auth.register.passwordHint")}</FieldHint>
          </div>
        </div>
        {errorKey && (
          <p role="alert" className="text-danger">
            {t(errorKey)}
          </p>
        )}
        <button
          type="submit"
          disabled={reset.isPending}
          className="tm-btn bg-primary-strong text-on-primary"
        >
          {t("auth.reset.save")}
        </button>
      </form>
      {reset.error?.code === "TOKEN_INVALID" && (
        <Link
          to="/olvide"
          className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
        >
          {t("auth.reset.requestNew")}
        </Link>
      )}
    </main>
  );
}
