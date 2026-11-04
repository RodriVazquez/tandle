import { useI18n } from "../i18n/index.jsx";
import { useDialogFocus } from "../lib/useDialogFocus.js";
import { currentWeek, FLAME } from "../lib/week.js";

// Ventanita de la racha: días seguidos, la semana actual de lunes a domingo (con llama los días de
// la racha actual, contados hacia atrás desde hoy, o desde ayer si hoy todavía no practicó; los que
// todavía no llegaron, más tenues) y la mejor racha. Se cierra con Escape, tocando afuera o "Cerrar". `closing`: hace la animación de
// salida y al terminar avisa con `onClosed`.
export default function StreakWeek({
  current,
  best,
  practicedToday,
  closing = false,
  onClose,
  onClosed,
}) {
  const { t, lang } = useI18n();
  const dialog = useDialogFocus(onClose);
  const days = currentWeek(lang);
  const firstDay = practicedToday ? 0 : 1;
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
        onAnimationEnd={(event) => {
          if (closing && event.target === event.currentTarget) {
            onClosed?.();
          }
        }}
        className={`absolute top-full right-0 z-50 mt-2 flex w-72 origin-top-right ${closing ? "pointer-events-none animate-pop-out" : "animate-page-in"} flex-col gap-3.5 rounded-tile border-2 border-frame-border bg-raised p-4.5 text-text shadow-soft`}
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
              const active = day.daysAgo >= firstDay && day.daysAgo < current + firstDay;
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
