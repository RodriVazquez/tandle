import { CHARACTERS } from "../components/characters.js";
import { systemGreeting } from "../lib/greeting.js";

// Los ocho personajes de la portada en tablet y escritorio, en las mismas posiciones que el hero de
// la landing (porcentajes de un bloque cuadrado). El tamaño del bloque sale de --cast, que define
// LandingPage. La viñeta del saludo (en el idioma del sistema) va arriba a la izquierda, donde la landing tiene "Practica con Tandle".
const CAST = [
  { key: "zeli", className: "left-[5%] top-[13%] w-[38%] -rotate-6 tm-float-a" },
  { key: "auri", className: "left-[46%] top-[-7%] w-[36%] rotate-5 tm-float-b" },
  { key: "ceri", className: "left-[33%] top-[54%] w-[44%] -rotate-3 tm-float-c" },
  { key: "fenn", className: "left-[78%] top-[71%] w-[22%] -rotate-8 tm-float-soft-a" },
  { key: "ode", className: "left-[83%] top-[10%] w-[22%] rotate-8 tm-float-ode" },
  { key: "rue", className: "left-[-14%] top-[52%] w-[42%] -rotate-6 tm-float-soft-b" },
  { key: "vex", className: "left-[50%] top-[36%] w-[22%] -rotate-12 tm-float-c" },
  { key: "eden", className: "left-[75.5%] top-[37%] w-[31%] rotate-8 tm-float-b" },
];

export default function LandingCast() {
  const greeting = systemGreeting();
  return (
    <div className="relative mt-[calc(0.07*var(--cast))] aspect-square w-(--cast) shrink-0">
      {CAST.map(({ key, className }) => (
        <img
          key={key}
          src={CHARACTERS[key]}
          alt=""
          className={`pointer-events-none absolute h-auto ${className}`}
        />
      ))}
      <span
        aria-hidden="true"
        lang={greeting.lang}
        className="absolute top-[-1%] left-[-11%] -rotate-4 tm-float-hello rounded-3xl rounded-br-md bg-terracotta px-5.5 py-2.5 font-display text-[clamp(18px,2.4vw,28px)] font-extrabold whitespace-nowrap text-cream"
      >
        {greeting.text}
      </span>
    </div>
  );
}
