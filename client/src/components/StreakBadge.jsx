import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useI18n } from "../i18n/index.jsx";
import { api } from "../lib/api.js";
import StreakWeek from "./StreakWeek.jsx";

// Píldora de racha (arriba a la derecha): la llama titila al pasar el cursor y, al tocarla, se abre
// la racha de la semana. `testId`: la barra superior de escritorio pasa null para que los E2E
// encuentren una sola racha (la de la pantalla). `flat`: sin marco ni sombra, con el borde fino
// del resto de los controles de la barra superior.
export default function StreakBadge({ testId = "streak", flat = false }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  // Al cerrar, la ventanita hace su animación de salida antes de desmontarse.
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef(null);
  // La llama titila sólo con el cursor encima; al salir, termina el titileo en curso y se queda quieta.
  const [hovering, setHovering] = useState(false);
  const [flickering, setFlickering] = useState(false);
  const progress = useQuery({
    queryKey: ["progress"],
    queryFn: () => api.get("/api/me/progress"),
  });
  const count = progress.data?.currentStreak ?? 0;

  function close() {
    if (!open || closing) {
      return;
    }
    setClosing(true);
    // Respaldo por si la animación no corre (por ejemplo, sin animaciones): se cierra igual.
    closeTimer.current = setTimeout(finishClose, 250);
  }

  function finishClose() {
    clearTimeout(closeTimer.current);
    setClosing(false);
    setOpen(false);
  }
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        data-testid={testId ?? undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        onMouseEnter={() => {
          setHovering(true);
          setFlickering(true);
        }}
        onMouseLeave={() => setHovering(false)}
        className={`tm-press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-raised py-2 pr-3.5 pl-2.5 font-display text-lg leading-none font-extrabold ${
          flat ? "border border-border" : "border-2 border-frame-border shadow-soft"
        }`}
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
          practicedToday={progress.data?.practicedToday ?? false}
          closing={closing}
          onClose={close}
          onClosed={finishClose}
        />
      )}
    </div>
  );
}
