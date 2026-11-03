import { Link } from "react-router";
import StreakBadge from "./StreakBadge.jsx";

// Fila de título de cada pantalla: flecha opcional para volver, el h1 y, a la derecha, la racha
// (sólo en celular: en tablet y escritorio la racha está en la barra superior). El h1 lleva un
// poco de padding abajo para que `truncate` no corte las letras que bajan (g, p, j).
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
        <h1 className="tm-title truncate pb-[0.14em] md:text-mid">{title}</h1>
      </div>
      {streak && (
        <div className="md:hidden">
          <StreakBadge />
        </div>
      )}
    </div>
  );
}
