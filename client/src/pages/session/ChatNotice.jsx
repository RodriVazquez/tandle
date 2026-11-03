import { useI18n } from "../../i18n/index.jsx";

// Mensaje del sistema dentro del chat (por ejemplo, "La videollamada finalizó"): centrado, porque no
// lo mandó ninguno de los dos, y en su propio contenedor para que se distinga de los mensajes.
// `partnerName` completa los avisos que nombran al compañero ("Ana rechazó la videollamada").
export default function ChatNotice({ notice, partnerName }) {
  const { t } = useI18n();
  return (
    <li
      role="status"
      data-testid="chat-notice"
      className="my-1 flex animate-pop-in items-center gap-2 self-center rounded-full border border-border bg-surface px-4 py-2 text-sm font-bold text-text"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-4.5 w-4.5 shrink-0 text-text-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="2.5" y="6" width="13" height="12" rx="3" />
        <path d="M15.5 10.5 21.5 7v10l-6-3.5" />
      </svg>
      {t(notice.key, { name: partnerName })}
    </li>
  );
}
