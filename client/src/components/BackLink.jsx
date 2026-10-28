import { Link } from "react-router";

// Flecha para volver de las pantallas sin barra inferior. Por defecto va arriba a la izquierda
// (el contenedor tiene que ser `relative`); con `inline` va en la fila del título.
export default function BackLink({ to, label, inline = false }) {
  const place = inline ? "-ml-3 shrink-0" : "absolute top-6 left-1";
  return (
    <Link
      to={to}
      aria-label={label}
      className={`${place} flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-150 ease-out hover:bg-surface active:scale-90`}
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
  );
}
