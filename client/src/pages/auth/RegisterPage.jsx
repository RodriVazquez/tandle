import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import AuthLayout from "../../components/AuthLayout.jsx";
import BirthDateInput from "../../components/BirthDateInput.jsx";
import { CHARACTERS } from "../../components/characters.js";
import FieldHint from "../../components/FieldHint.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

export const route = { path: "/registro", layout: "bare", guard: "public" };

const FIELDS = [
  {
    name: "displayName",
    type: "text",
    autoComplete: "nickname",
    maxLength: 40,
    placeholder: "auth.register.displayNamePlaceholder",
  },
  { name: "email", type: "email", autoComplete: "email", placeholder: "auth.emailPlaceholder" },
  // En escritorio, contraseña y fecha van lado a lado (`half`).
  { name: "password", type: "password", autoComplete: "new-password", minLength: 8, half: true },
  { name: "birthDate", type: "date", autoComplete: "bday", half: true },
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
    <AuthLayout
      title={t("auth.register.title")}
      subtitle={t("auth.register.subtitle")}
      headline={t("auth.register.headline")}
      panel="bg-mustard"
      character={CHARACTERS.ceri}
      characterPlace="-right-[13%] -bottom-[10%]"
    >
      <form
        className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:gap-x-4 lg:gap-y-[clamp(0.375rem,1.6dvh,0.75rem)]"
        onSubmit={handleSubmit}
        noValidate
      >
        {FIELDS.map((field) => {
          const id = `register-${field.name}`;
          const hasError = Boolean(fieldErrors[field.name]);
          const Field =
            field.type === "password"
              ? PasswordInput
              : field.type === "date"
                ? BirthDateInput
                : "input";
          return (
            <div
              key={field.name}
              className={`flex min-w-0 flex-col gap-2.5 lg:gap-[clamp(0.25rem,1.2dvh,0.625rem)] ${
                field.half ? "" : "lg:col-span-2"
              }`}
            >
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
                  placeholder={field.placeholder ? t(field.placeholder) : undefined}
                  required
                  aria-invalid={hasError}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  className={input}
                  value={values[field.name]}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      // BirthDateInput devuelve la fecha ISO directamente.
                      [field.name]: typeof event === "string" ? event : event.target.value,
                    }))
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
          <p role="alert" className="text-danger lg:col-span-2">
            {t(errorKey)}
          </p>
        )}
        <button
          type="submit"
          disabled={register.isPending}
          className="tm-btn bg-primary-strong text-on-primary lg:col-span-2 lg:mt-1"
        >
          {t("auth.register.submit")}
        </button>
      </form>
      <p className="-mt-2 inline-flex min-h-11 items-center justify-center gap-1.5 text-lg text-text-muted">
        {t("auth.register.haveAccountQuestion")}
        <Link
          to="/entrar"
          className="font-bold text-text underline underline-offset-4 transition-opacity duration-200 hover:opacity-70"
        >
          {t("auth.register.login")}
        </Link>
      </p>
    </AuthLayout>
  );
}
