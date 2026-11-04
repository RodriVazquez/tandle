import { useQuery } from "@tanstack/react-query";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { currentWeek, FLAME } from "../../lib/week.js";

// Tarjeta de racha de Practicar (tablet y escritorio): días seguidos y la semana de lunes a
// domingo, con llama en los días de la racha actual (hasta hoy, o hasta ayer si hoy todavía no
// practicó). Los datos son los mismos de la píldora.
export default function StreakCard() {
  const { t, lang } = useI18n();
  const progress = useQuery({
    queryKey: ["progress"],
    queryFn: () => api.get("/api/me/progress"),
  });
  const count = progress.data?.currentStreak ?? 0;
  const practicedToday = progress.data?.practicedToday ?? false;
  const firstDay = practicedToday ? 0 : 1;
  const days = currentWeek(lang);
  let hint = "practice.streakKeep";
  if (practicedToday) {
    hint = "practice.streakDone";
  } else if (count === 0) {
    hint = "practice.streakStart";
  }
  return (
    <section className="flex h-full flex-col gap-4 rounded-tile bg-raised p-5 shadow-soft">
      <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-logo-orange">
          <path d={FLAME} />
        </svg>
        {t(count === 1 ? "practice.streakOne" : "practice.streakTitle", { count })}
      </h2>
      <ol className="m-0 grid list-none grid-cols-7 gap-1.5 p-0">
        {days.map((day) => {
          const active = day.daysAgo >= firstDay && day.daysAgo < count + firstDay;
          const isToday = day.daysAgo === 0;
          return (
            <li key={day.key} className="flex flex-col items-center gap-1.5">
              <span
                className={`flex aspect-square w-full max-w-10 items-center justify-center rounded-full border-2 ${
                  active ? "border-transparent bg-orange/25" : "border-border bg-tile"
                } ${isToday ? "border-orange" : ""}`}
              >
                {active && (
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-logo-orange">
                    <path d={FLAME} />
                  </svg>
                )}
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
      <p className="text-sm font-semibold text-text-muted">{t(hint)}</p>
    </section>
  );
}
