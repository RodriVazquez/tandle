import { useI18n } from "../i18n/index.jsx";
import { useDialogFocus } from "../lib/useDialogFocus.js";

const LOCALES = { es: "es-AR", en: "en-US" };
const DAYS_SHOWN = 7;
const FLAME =
  "M12.5 2C13 5.5 18 8 18 14a6 6 0 0 1-12 0c0-2.2 1-3.8 2.2-5 .3 1.5 1 2.3 2 2.6C9.8 8 10.8 4.5 12.5 2z";

// La semana actual de lunes a domingo, con la inicial de cada día según el idioma. `daysAgo` es
// cuántos días pasaron hasta hoy (negativo para los días que todavía no llegaron).
function currentWeek(lang) {
  const format = new Intl.DateTimeFormat(LOCALES[lang], { weekday: "narrow" });
  const today = new Date();
  const todayIndex = (today.getDay() + 6) % 7; // lunes = 0 … domingo = 6
  return Array.from({ length: DAYS_SHOWN }, (_, i) => {
    const day = new Date(today);
    day.setDate(today.getDate() - todayIndex + i);
    const daysAgo = todayIndex - i;
    return { key: day.toDateString(), label: format.format(day), daysAgo };
  });
}

// Ventanita de la racha: días seguidos, la semana actual de lunes a domingo (con llama los días de
// la racha actual, contados hacia atrás desde hoy; los que todavía no llegaron, más tenues) y la
// mejor racha. Se cierra con Escape, tocando afuera o "Cerrar".
export default function StreakWeek({ current, best, onClose }) {
  const { t, lang } = useI18n();
  const dialog = useDialogFocus(onClose);
  const days = currentWeek(lang);
  let summary = t("streak.none");
  if (current === 1) {
    summary = t("streak.oneDay");
  } else if (current > 1) {
    summary = t("streak.days", { count: current });
  }

  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        aria-label={t("streak.close")}
        onClick={onClose}
        className="fixed inset-0 z-40 cursor-default"
      />
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-label={t("streak.title")}
        onKeyDown={dialog.onKeyDown}
        className="absolute top-full right-0 z-50 mt-2 flex w-72 origin-top-right animate-page-in flex-col gap-3.5 rounded-tile border-2 border-frame-border bg-raised p-4.5 text-text shadow-soft"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-xl font-extrabold tracking-tight">{t("streak.title")}</p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-2.5 py-1 text-sm font-bold text-text-muted transition-colors hover:text-text"
          >
            {t("streak.close")}
          </button>
        </div>
        <p className="font-semibold">{summary}</p>
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold text-text-muted">{t("streak.week")}</p>
          <ol className="m-0 grid list-none grid-cols-7 gap-1 p-0">
            {days.map((day) => {
              const isToday = day.daysAgo === 0;
              const upcoming = day.daysAgo < 0;
              const active = !upcoming && day.daysAgo < current;
              return (
                <li key={day.key} className="flex flex-col items-center gap-1">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full ${
                      active ? "bg-orange/25" : "bg-surface"
                    } ${isToday ? "ring-2 ring-orange" : ""} ${upcoming ? "opacity-50" : ""}`}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className={`h-5 w-5 ${active ? "fill-logo-orange" : "fill-border"}`}
                    >
                      <path d={FLAME} />
                    </svg>
                  </span>
                  <span
                    className={`text-xs uppercase ${isToday ? "font-extrabold" : "font-semibold text-text-muted"}`}
                  >
                    {day.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <p className="text-sm font-semibold text-text-muted">{t("streak.best", { count: best })}</p>
      </div>
    </>
  );
}
