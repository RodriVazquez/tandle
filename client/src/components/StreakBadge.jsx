import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useI18n } from "../i18n/index.jsx";
import { api } from "../lib/api.js";
import StreakWeek from "./StreakWeek.jsx";

// Píldora de racha (arriba a la derecha): la llama titila al pasar el cursor y, al tocarla, se abre
// la racha de la semana.
export default function StreakBadge() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  // La llama titila sólo con el cursor encima; al salir, termina el titileo en curso y se queda quieta.
  const [hovering, setHovering] = useState(false);
  const [flickering, setFlickering] = useState(false);
  const progress = useQuery({
    queryKey: ["progress"],
    queryFn: () => api.get("/api/me/progress"),
  });
  const count = progress.data?.currentStreak ?? 0;
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        data-testid="streak"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onMouseEnter={() => {
          setHovering(true);
          setFlickering(true);
        }}
        onMouseLeave={() => setHovering(false)}
        className="tm-press inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-frame-border bg-raised py-2 pr-3.5 pl-2.5 font-display text-lg leading-none font-extrabold shadow-soft"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={`h-5.5 w-5.5 origin-bottom fill-logo-orange ${flickering ? "animate-flame" : ""}`}
          onAnimationIteration={() => {
            if (!hovering) {
              setFlickering(false);
            }
          }}
        >
          <path d="M12.5 2C13 5.5 18 8 18 14a6 6 0 0 1-12 0c0-2.2 1-3.8 2.2-5 .3 1.5 1 2.3 2 2.6C9.8 8 10.8 4.5 12.5 2z" />
        </svg>
        <span aria-hidden="true">{count}</span>
        <span className="sr-only">
          {t("progress.streakLabel", { count })}. {t("streak.open")}
        </span>
      </button>
      {open && (
        <StreakWeek
          current={count}
          best={progress.data?.bestStreak ?? 0}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
