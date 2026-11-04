import { useI18n } from "../../i18n/index.jsx";

const LOCALES = { es: "es-AR", en: "en-US" };

// Una consulta de Contacto: quién escribió (y su cuenta, si tenía sesión), cuándo, el motivo y el
// mensaje. "Responder" abre el programa de correo con la dirección y el asunto; las nuevas se
// marcan como respondidas y cualquiera se puede borrar (con confirmación, en ContactMessages).
export default function ContactMessage({ contact, busy, onAnswered, onDelete }) {
  const { t, lang } = useI18n();
  const date = (value) =>
    new Date(value).toLocaleString(LOCALES[lang], { dateStyle: "short", timeStyle: "short" });
  const subject = encodeURIComponent(`Re: ${contact.reason}`);
  return (
    <li
      data-testid={`admin-contact-${contact.id}`}
      data-status={contact.status}
      className="flex flex-col gap-3 rounded-tile border-2 border-border px-4 py-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="flex min-w-0 flex-col">
          <span className="font-bold break-words">{contact.name}</span>
          <span className="text-sm break-all text-text-muted">{contact.email}</span>
          {contact.user && (
            <span className="text-sm text-text-muted">
              {t("admin.contacts.account", { name: contact.user.displayName })}
            </span>
          )}
        </p>
        <p className="text-sm text-text-muted">{date(contact.createdAt)}</p>
      </div>
      <p>
        <span className="text-text-muted">{t("admin.contacts.reason")}: </span>
        <span className="font-semibold break-words">{contact.reason}</span>
      </p>
      <p className="rounded-input bg-surface px-3 py-2 break-words whitespace-pre-wrap">
        {contact.message}
      </p>
      {contact.answeredBy && (
        <p className="text-sm font-semibold">
          {t("admin.contacts.answeredBy", {
            name: contact.answeredBy.displayName,
            date: date(contact.answeredAt),
          })}
        </p>
      )}
      {/* Lado a lado mientras entran sin cortar el texto; si no, bajan de fila. */}
      <div className="flex flex-wrap gap-2">
        <a
          href={`mailto:${contact.email}?subject=${subject}`}
          className="tm-btn min-h-11 flex-1 border-2 border-outline px-4 text-sm whitespace-nowrap hover:bg-surface"
        >
          {t("admin.contacts.reply")}
        </a>
        {contact.status === "new" && (
          <button
            type="button"
            disabled={busy}
            onClick={onAnswered}
            className="tm-btn min-h-11 flex-1 bg-primary-strong px-4 text-sm whitespace-nowrap text-on-primary"
          >
            {t("admin.contacts.markAnswered")}
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={onDelete}
          className="tm-btn min-h-11 flex-1 border-2 border-danger px-4 text-sm whitespace-nowrap text-danger"
        >
          {t("admin.contacts.delete")}
        </button>
      </div>
    </li>
  );
}
