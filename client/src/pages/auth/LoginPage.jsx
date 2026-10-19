import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

export const route = { path: "/entrar", layout: "bare", guard: "public" };

const ERROR_KEYS = {
  INVALID_CREDENTIALS: "auth.login.invalid",
  ACCOUNT_SUSPENDED: "auth.login.suspended",
  RATE_LIMITED: "auth.rateLimited",
};

const input =
  "min-h-11 w-full rounded-input border border-border bg-surface px-3 text-text focus:border-primary";

// Sólo rutas internas: evita redirecciones abiertas a otro sitio.
function safeNext(value) {
  return value?.startsWith("/") && !value.startsWith("//") ? value : "/descubrir";
}

export default function LoginPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  // Aviso que deja otra pantalla al redirigir acá (por ejemplo, el reset de contraseña).
  const noticeKey = useLocation().state?.notice;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const login = useMutation({
    mutationFn: (body) => api.post("/api/auth/login", body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      navigate(safeNext(searchParams.get("next")), { replace: true });
    },
  });

  function handleSubmit(event) {
    event.preventDefault();
    login.mutate({ email, password });
  }

  const errorKey = login.error ? (ERROR_KEYS[login.error.code] ?? "common.error") : null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-6 px-4">
      <h1 className="text-2xl font-bold">{t("auth.login.title")}</h1>
      {noticeKey && (
        <p role="status" className="text-success">
          {t(noticeKey)}
        </p>
      )}
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col gap-1">
          <label htmlFor="login-email" className="font-semibold">
            {t("auth.login.email")}
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            className={input}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="login-password" className="font-semibold">
            {t("auth.login.password")}
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            className={input}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {errorKey && (
          <p role="alert" className="text-danger">
            {t(errorKey)}
          </p>
        )}
        <button
          type="submit"
          disabled={login.isPending}
          className="min-h-11 rounded-full bg-primary-strong px-6 font-semibold text-on-primary transition-opacity duration-150 ease-out active:opacity-80 disabled:opacity-60"
        >
          {t("auth.login.submit")}
        </button>
      </form>
      <div className="flex flex-col gap-2">
        <Link to="/olvide" className="inline-flex min-h-11 items-center text-primary underline">
          {t("auth.login.forgot")}
        </Link>
        <Link to="/registro" className="inline-flex min-h-11 items-center text-primary underline">
          {t("auth.login.register")}
        </Link>
      </div>
    </main>
  );
}
