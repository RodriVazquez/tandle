import { useMutation } from "@tanstack/react-query";
import { useId, useState } from "react";
import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { useDialogFocus } from "../../lib/useDialogFocus.js";
import { CloseIcon, Spark } from "../session/SuggestionParts.jsx";

// Por ahora Plus no se paga en la app: lo activa el equipo a mano. Este formulario manda el pedido
// por el mismo camino que Contacto (POST /api/contact, ver server/contact/routes.js), con
// "Quiero Plus" como motivo, y el mail le llega al equipo con la dirección de la persona.
const EMPTY = { name: "", email: "", message: "", website: "" };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ERROR_KEYS = { RATE_LIMITED: "auth.rateLimited", VALIDATION_ERROR: "contact.invalid" };

export default function PlusRequestDialog({ onClose }) {
  const { t } = useI18n();
  const titleId = useId();
  const dialog = useDialogFocus(onClose);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  const send = useMutation({ mutationFn: (body) => api.post("/api/contact", body) });

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: false }));
  }

  function submit(event) {
    event.preventDefault();
    const found = {
      name: !values.name.trim(),
      email: !EMAIL_PATTERN.test(values.email.trim()),
    };
    setErrors(found);
    if (found.name || found.email) {
      return;
    }
    send.mutate({
      name: values.name.trim(),
      email: values.email.trim(),
      reason: t("plans.request.reason"),
      message: values.message.trim() || t("plans.request.defaultMessage"),
      ...(values.website ? { website: values.website } : {}),
    });
  }

  const errorKey = send.error ? (ERROR_KEYS[send.error.code] ?? "common.error") : null;

  function field(name, props) {
    const id = `plus-${name}`;
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={id} className="font-semibold">
          {t(`plans.request.${name}`)}
        </label>
        <input
          id={id}
          name={name}
          value={values[name]}
          onChange={(event) => update(name, event.target.value)}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `${id}-error` : undefined}
          required
          className="tm-field w-full border-outline"
          {...props}
        />
        {errors[name] && (
          <p id={`${id}-error`} className="text-sm text-danger">
            {t(`contact.errors.${name}`)}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 animate-page-in cursor-default bg-scrim"
      />
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={dialog.onKeyDown}
        className="relative flex max-h-[90dvh] w-full max-w-115 animate-pop-in flex-col gap-4 overflow-y-auto rounded-card bg-surface p-6 shadow-modal sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t("plans.request.close")}
          className="absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full text-text-muted hover:text-text"
        >
          <CloseIcon />
        </button>
        {send.isSuccess ? (
          <div role="status" className="flex flex-col items-center gap-3 py-2 text-center">
            <img src={CHARACTERS.auri} alt="" className="h-auto w-28 tm-float-soft-a" />
            <h2 id={titleId} className="tm-title">
              {t("plans.request.doneTitle")}
            </h2>
            <p className="text-text-muted">{t("plans.request.doneText")}</p>
            <button
              type="button"
              onClick={onClose}
              className="tm-btn mt-2 bg-primary-strong px-8 text-on-primary"
            >
              {t("plans.request.close")}
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-1.5 pr-10">
              <h2 id={titleId} className="flex items-center gap-2 tm-title">
                <Spark full className="h-6 w-6 text-mustard" />
                {t("plans.request.title")}
              </h2>
              <p className="leading-snug text-text-muted">{t("plans.request.text")}</p>
            </div>
            <form onSubmit={submit} noValidate className="flex flex-col gap-3.5">
              {/* Campo trampa para bots, igual que en Contacto. */}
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
              {field("name", { type: "text", autoComplete: "name", maxLength: 60 })}
              {field("email", { type: "email", autoComplete: "email", maxLength: 254 })}
              <div className="flex flex-col gap-2">
                <label htmlFor="plus-message" className="font-semibold">
                  {t("plans.request.message")}{" "}
                  <span className="font-normal text-text-muted">{t("plans.request.optional")}</span>
                </label>
                <textarea
                  id="plus-message"
                  name="message"
                  rows={2}
                  maxLength={1000}
                  value={values.message}
                  onChange={(event) => update("message", event.target.value)}
                  className="tm-area min-h-21 w-full resize-none border-outline"
                />
              </div>
              {errorKey && (
                <p role="alert" className="text-danger">
                  {t(errorKey)}
                </p>
              )}
              <button
                type="submit"
                disabled={send.isPending}
                className="tm-btn mt-1 bg-mustard text-ink disabled:opacity-60"
              >
                {send.isPending ? t("contact.sending") : t("plans.request.submit")}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
