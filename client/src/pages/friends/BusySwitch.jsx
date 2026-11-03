import { useI18n } from "../../i18n/index.jsx";

// Interruptor "No disponible": encendido, nadie puede invitarte a practicar. En tablet y escritorio
// es más bajo (texto e interruptor más chicos) para que la lista de amigos entre en la pantalla.
export default function BusySwitch({ busy, onToggle }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={busy}
      onClick={onToggle}
      title={t("friends.busyHint")}
      className="mt-1 flex min-h-11 items-center justify-between gap-3 rounded-tile bg-surface px-4.5 py-4 text-left md:mt-0 md:px-4 md:py-2"
    >
      <span className="font-display tm-section md:text-xl">{t("friends.unavailable")}</span>
      <span
        aria-hidden="true"
        className={`flex h-8.5 w-14.5 shrink-0 items-center rounded-full border-2 p-0.5 transition-colors duration-300 ease-smooth md:h-7 md:w-12 ${
          busy ? "border-terracotta bg-terracotta" : "border-outline"
        }`}
      >
        <span
          className={`h-6 w-6 rounded-full transition-transform duration-300 ease-smooth md:h-5 md:w-5 ${
            busy ? "translate-x-6 bg-cream md:translate-x-5" : "translate-x-0 bg-outline"
          }`}
        />
      </span>
    </button>
  );
}
