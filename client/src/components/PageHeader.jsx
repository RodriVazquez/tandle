import { Link } from "react-router";
import StreakBadge from "./StreakBadge.jsx";

// Fila de título de cada pantalla: flecha opcional para volver, el h1 y, a la derecha, la racha.
export default function PageHeader({ title, backTo, backLabel, streak = false }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-1">
        {backTo && (
          <Link
            to={backTo}
            aria-label={backLabel}
            className="-ml-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform duration-150 ease-out active:scale-90"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Link>
        )}
        <h1 className="tm-title truncate">{title}</h1>
      </div>
      {streak && <StreakBadge />}
    </div>
  );
}
