import { useI18n } from "../../i18n/index.jsx";

// "Emma está escribiendo…" / "Emma está grabando un audio…": una burbuja del compañero con tres
// puntitos, al final del chat. Sin actividad no ocupa lugar.
export default function PartnerActivity({ activity, partnerName }) {
  const { t } = useI18n();
  if (!activity) {
    return null;
  }
  const text =
    activity === "recording"
      ? t("session.partnerRecording", { name: partnerName })
      : t("session.partnerTyping", { name: partnerName });
  return (
    <li
      data-testid="partner-activity"
      data-status={activity}
      className="flex animate-pop-in items-center gap-2.5 self-start rounded-bubble rounded-bl-sm bg-tile px-4 py-2.5 text-sm font-semibold text-text-muted"
    >
      <span aria-hidden="true" className="flex items-center gap-1">
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className={`h-1.5 w-1.5 animate-bounce rounded-full ${
              activity === "recording" ? "bg-danger" : "bg-text-muted"
            }`}
            style={{ animationDelay: `${dot * 0.15}s` }}
          />
        ))}
      </span>
      {text}
    </li>
  );
}
