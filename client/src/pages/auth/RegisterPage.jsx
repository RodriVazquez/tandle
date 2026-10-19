import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

export const route = { path: "/registro", layout: "bare", guard: "public" };

const FIELDS = [
  { name: "email", type: "email", autoComplete: "email" },
  { name: "password", type: "password", autoComplete: "new-password", minLength: 8 },
  { name: "displayName", type: "text", autoComplete: "nickname", maxLength: 40 },
  { name: "birthDate", type: "date", autoComplete: "bday" },
];

const ERROR_KEYS = {
  UNDERAGE: "auth.register.underage",
  EMAIL_TAKEN: "auth.register.emailTaken",
  RATE_LIMITED: "auth.rateLimited",
  VALIDATION_ERROR: "auth.register.invalid",
};

const input =
  "min-h-11 w-full rounded-input border border-border bg-surface px-3 text-text focus:border-primary";

export default function RegisterPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [values, setValues] = useState({
    email: "",
    password: "",
    displayName: "",
    birthDate: "",
  });

  const register = useMutation({
    mutationFn: (body) => api.post("/api/auth/register", body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      navigate("/verifica-tu-email", { replace: true });
    },
  });

  function handleSubmit(event) {
    event.preventDefault();
    register.mutate(values);
  }

  const fieldErrors = register.error?.details ?? {};
  const errorKey = register.error ? (ERROR_KEYS[register.error.code] ?? "common.error") : null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-6 px-4 py-8">
      <h1 className="text-2xl font-bold">{t("auth.register.title")}</h1>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        {FIELDS.map((field) => {
          const id = `register-${field.name}`;
          const hasError = Boolean(fieldErrors[field.name]);
          return (
            <div key={field.name} className="flex flex-col gap-1">
              <label htmlFor={id} className="font-semibold">
                {t(`auth.register.${field.name}`)}
              </label>
              <input
                id={id}
                type={field.type}
                autoComplete={field.autoComplete}
                minLength={field.minLength}
                maxLength={field.maxLength}
                required
                aria-invalid={hasError}
                aria-describedby={hasError ? `${id}-error` : undefined}
                className={input}
                value={values[field.name]}
                onChange={(event) =>
                  setValues((current) => ({ ...current, [field.name]: event.target.value }))
                }
              />
              {field.name === "password" && (
                <p className="text-sm text-text-muted">{t("auth.register.passwordHint")}</p>
              )}
              {hasError && (
                <p id={`${id}-error`} className="text-sm text-danger">
                  {t(`auth.register.errors.${field.name}`)}
                </p>
              )}
            </div>
          );
        })}
        {errorKey && (
          <p role="alert" className="text-danger">
            {t(errorKey)}
          </p>
        )}
        <button
          type="submit"
          disabled={register.isPending}
          className="min-h-11 rounded-full bg-primary-strong px-6 font-semibold text-on-primary transition-opacity duration-150 ease-out active:opacity-80 disabled:opacity-60"
        >
          {t("auth.register.submit")}
        </button>
      </form>
      <Link to="/entrar" className="inline-flex min-h-11 items-center text-primary underline">
        {t("auth.register.haveAccount")}
      </Link>
    </main>
  );
}
