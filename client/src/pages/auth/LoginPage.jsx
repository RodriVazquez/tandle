import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import BackLink from "../../components/BackLink.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

export const route = { path: "/entrar", layout: "bare", guard: "public" };

const ERROR_KEYS = {
  INVALID_CREDENTIALS: "auth.login.invalid",
  ACCOUNT_SUSPENDED: "auth.login.suspended",
  RATE_LIMITED: "auth.rateLimited",
};

const input = "tm-field w-full border-outline";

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
      <div className="flex items-center gap-1">
        <BackLink to="/" label={t("auth.back")} inline />
        <h1 className="tm-title">{t("auth.login.title")}</h1>
      </div>
      {noticeKey && (
        <p role="status" className="text-success">
          {t(noticeKey)}
        </p>
      )}
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-col gap-2.5">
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
        <div className="flex flex-col gap-2.5">
          <label htmlFor="login-password" className="font-semibold">
            {t("auth.login.password")}
          </label>
          <PasswordInput
            id="login-password"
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
          className="tm-btn bg-primary-strong text-on-primary"
        >
          {t("auth.login.submit")}
        </button>
      </form>
      <div className="-mt-2 flex flex-col gap-2">
        <Link
          to="/olvide"
          className="inline-flex min-h-11 items-center justify-center font-bold transition-opacity duration-200 hover:opacity-70"
        >
          {t("auth.login.forgot")}
        </Link>
      </div>
    </main>
  );
}
