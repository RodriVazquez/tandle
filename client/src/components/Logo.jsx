import { useId } from "react";

// Logo de Tandle: tile blanco con dos aros entrelazados (violeta y naranja) y sombra violeta.
// `size` es una clase de alto/ancho de Tailwind (p. ej. "h-10 w-10").
export default function Logo({ size = "h-10 w-10", className = "" }) {
  const clipId = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={`tm-logo shrink-0 ${size} ${className}`}>
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="64" height="32" />
        </clipPath>
      </defs>
      <rect x="3" y="3" width="58" height="58" rx="18" className="fill-white" />
      <circle cx="25" cy="32" r="11" fill="none" strokeWidth="6.5" className="stroke-logo-violet" />
      <circle cx="39" cy="32" r="11" fill="none" strokeWidth="6.5" className="stroke-logo-orange" />
      <g clipPath={`url(#${clipId})`}>
        <circle cx="25" cy="32" r="11" fill="none" strokeWidth="10" className="stroke-white" />
        <circle
          cx="25"
          cy="32"
          r="11"
          fill="none"
          strokeWidth="6.5"
          className="stroke-logo-violet"
        />
      </g>
    </svg>
  );
}
