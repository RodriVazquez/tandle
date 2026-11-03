import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import ReasonField from "./ReasonField.jsx";

// Contrato del servidor (server/contact/routes.js), que reenvía el mensaje por mail al equipo:
//   POST /api/contact  { name, email, reason, message, website? }
//   202 → { data: { sent: true } }
//   422 → { error: { code: "VALIDATION_ERROR", details: { <campo>: [...] } } }
//   429 → { error: { code: "RATE_LIMITED" } }
// `website` es un campo trampa invisible: si llega con algo, el servidor no manda el mail.
const FIELDS = [
  { name: "name", type: "text", autoComplete: "name", maxLength: 60 },
  { name: "email", type: "email", autoComplete: "email", maxLength: 254 },
];

const MESSAGE_MAX = 1000;

const ERROR_KEYS = {
  RATE_LIMITED: "auth.rateLimited",
  VALIDATION_ERROR: "contact.invalid",
};

const EMPTY = { name: "", email: "", reason: "", message: "", website: "" };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Revisión rápida antes de enviar, para no viajar al servidor con campos vacíos. El servidor
// valida de nuevo y sus errores se muestran igual.
function validate(values) {
  const errors = {};
  for (const key of ["name", "reason", "message"]) {
    if (!values[key].trim()) {
      errors[key] = true;
    }
  }
  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = true;
  }
  return errors;
}

const input = "tm-field w-full border-outline";

// Formulario de Contacto: nombre, email, motivo y mensaje. Valida en el navegador y después en el
// servidor; al enviarse bien, se vacía y muestra el aviso de "gracias".
export default function ContactForm() {
  const { t } = useI18n();
  const [values, setValues] = useState(EMPTY);
  const [localErrors, setLocalErrors] = useState({});

  const send = useMutation({
    mutationFn: (body) => api.post("/api/contact", body),
    onSuccess: () => {
      setValues(EMPTY);
      setLocalErrors({});
    },
  });

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    if (localErrors[name]) {
      setLocalErrors((current) => ({ ...current, [name]: false }));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const errors = validate(values);
    setLocalErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }
    send.mutate({
      name: values.name.trim(),
      email: values.email.trim(),
      reason: values.reason.trim(),
      message: values.message.trim(),
      ...(values.website ? { website: values.website } : {}),
    });
  }

  const serverErrors = send.error?.details ?? {};
  const hasError = (name) => Boolean(localErrors[name] || serverErrors[name]);
  const errorKey = send.error ? (ERROR_KEYS[send.error.code] ?? "common.error") : null;

  function fieldProps(name, extraDescribedBy) {
    const id = `contact-${name}`;
    const describedBy = [hasError(name) ? `${id}-error` : null, extraDescribedBy]
      .filter(Boolean)
      .join(" ");
    return {
      id,
      name,
      "aria-invalid": hasError(name),
      "aria-describedby": describedBy || undefined,
      value: values[name],
      onChange: (event) => update(name, event.target.value),
    };
  }

  function fieldError(name) {
    if (!hasError(name)) {
      return null;
    }
    return (
      <p id={`contact-${name}-error`} className="text-sm text-danger">
        {t(`contact.errors.${name}`)}
      </p>
    );
  }

  return (
    <form className="flex flex-col gap-4 lg:gap-3" onSubmit={handleSubmit} noValidate>
      {/* Campo trampa para bots: invisible, sin foco y oculto a lectores de pantalla. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={values.website}
        onChange={(event) => update("website", event.target.value)}
        className="sr-only"
      />
      <div className="grid gap-4 md:grid-cols-2 lg:gap-3">
        {FIELDS.map((field) => (
          <div key={field.name} className="flex flex-col gap-2.5 lg:gap-2">
            <label htmlFor={`contact-${field.name}`} className="font-semibold">
              {t(`contact.${field.name}`)}
            </label>
            <input
              {...fieldProps(field.name)}
              type={field.type}
              autoComplete={field.autoComplete}
              maxLength={field.maxLength}
              required
              className={input}
            />
            {fieldError(field.name)}
          </div>
        ))}
      </div>

      <ReasonField
        inputProps={fieldProps("reason", "contact-reason-hint")}
        onSuggest={(text) => update("reason", text)}
        error={fieldError("reason")}
      />

      <div className="flex flex-col gap-2.5 lg:gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="contact-message" className="font-semibold">
            {t("contact.message")}
          </label>
          <span className="text-sm text-text-muted tabular-nums" aria-hidden="true">
            {values.message.length}/{MESSAGE_MAX}
          </span>
        </div>
        <textarea
          {...fieldProps("message")}
          rows={2}
          maxLength={MESSAGE_MAX}
          required
          placeholder={t("contact.messagePlaceholder")}
          // Arranca con dos renglones y crece mientras se escribe (hasta seis), en los
          // navegadores que lo permiten; en el resto queda en dos y hace scroll.
          className="tm-area max-h-46 min-h-21 w-full border-outline [field-sizing:content]"
        />
        {fieldError("message")}
      </div>

      {send.isSuccess && (
        <p role="status" className="font-semibold text-success">
          {t("contact.sent")}
        </p>
      )}
      {errorKey && (
        <p role="alert" className="text-danger">
          {t(errorKey)}
        </p>
      )}

      <button
        type="submit"
        disabled={send.isPending}
        className="tm-btn mt-1 min-h-15 bg-mustard text-lg text-ink md:self-start md:px-8 lg:mt-0 lg:min-h-14"
      >
        {send.isPending ? t("contact.sending") : t("contact.submit")}
      </button>
    </form>
  );
}
