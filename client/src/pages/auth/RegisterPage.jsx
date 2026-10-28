import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import BackLink from "../../components/BackLink.jsx";
import FieldHint from "../../components/FieldHint.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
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

const input = "tm-field w-full border-outline";

export default function RegisterPage() {
  const { t } = useI18n();
  // "Mínimo 8 caracteres" se muestra sólo mientras se escribe la contraseña.
  const [passwordFocused, setPasswordFocused] = useState(false);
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
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-5 px-4 pt-6 pb-6">
      <div className="flex items-center gap-1">
        <BackLink to="/" label={t("auth.back")} inline />
        <h1 className="tm-title">{t("auth.register.title")}</h1>
      </div>
      <form className="flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
        {FIELDS.map((field) => {
          const id = `register-${field.name}`;
          const hasError = Boolean(fieldErrors[field.name]);
          const Field = field.type === "password" ? PasswordInput : "input";
          return (
            <div key={field.name} className="flex flex-col gap-2.5">
              <label htmlFor={id} className="font-semibold">
                {t(`auth.register.${field.name}`)}
              </label>
              <div
                {...(field.name === "password"
                  ? {
                      onFocus: () => setPasswordFocused(true),
                      // Sigue abierta si el foco pasa al botón del ojo (sigue dentro del campo).
                      onBlur: (event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) {
                          setPasswordFocused(false);
                        }
                      },
                    }
                  : {})}
              >
                <Field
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
                  <FieldHint open={passwordFocused}>{t("auth.register.passwordHint")}</FieldHint>
                )}
              </div>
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
          className="tm-btn bg-primary-strong text-on-primary"
        >
          {t("auth.register.submit")}
        </button>
      </form>
      <Link
        to="/entrar"
        className="-mt-2 inline-flex min-h-11 items-center justify-center font-bold transition-opacity duration-200 hover:opacity-70"
      >
        {t("auth.register.haveAccount")}
      </Link>
    </main>
  );
}
