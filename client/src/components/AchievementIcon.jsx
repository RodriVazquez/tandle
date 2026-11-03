// Ícono de línea de cada logro sobre un cuadrado pastel (atenuado si está bloqueado). Al pasar el
// cursor (`wiggling`) se mueve sólo el dibujo, cada uno a su manera: las manos se dan un apretón, el chat salta,
// el cronómetro suena, la llama titila, el trofeo se levanta, las tarjetas se mezclan, las estrellitas
// titilan y la diana marca el acierto. Las clases se escriben enteras para que Tailwind las genere.
const ICONS = {
  first_match: {
    // Apretón de manos (trazo del set de íconos Lucide, licencia ISC).
    motion: "animate-ach-handshake",
    bg: "bg-mustard",
    paths: [
      "m11 17 2 2a1 1 0 1 0 3-3",
      "m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4",
      "m21 3 1 11h-2",
      "M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3",
      "M3 4h8",
    ],
  },
  first_session: {
    motion: "animate-ach-chat",
    bg: "bg-lilac",
    paths: [
      "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z",
    ],
  },
  first_extended_session: {
    motion: "animate-ach-clock",
    bg: "bg-sky",
    paths: ["M19.5 13.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z", "M12 9.5v4l2.5 1.5M9.5 3h5"],
  },
  streak_3: {
    motion: "animate-ach-flame",
    bg: "bg-orange",
    paths: [
      "M12 2.5c.5 3.5 5.5 6 5.5 11.5a5.5 5.5 0 0 1-11 0c0-2.2 1-3.8 2.2-5 .3 1.5 1 2.3 2 2.6C9.8 8 10.8 4.5 12 2.5z",
    ],
  },
  streak_7: {
    motion: "animate-ach-trophy",
    bg: "bg-sage",
    paths: [
      "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8.5 20h7",
    ],
  },
  flashcards_50: {
    motion: "animate-ach-cards",
    bg: "bg-mustard",
    paths: [
      "M6 7h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z",
      "M8 4h10a2 2 0 0 1 2 2v11",
    ],
  },
  first_ai_session: {
    // Cada estrellita se anima por separado (no el dibujo entero); termina con la chica.
    pathMotions: ["animate-ach-twinkle", "animate-ach-twinkle-late"],
    endsOn: "ach-twinkle-late",
    bg: "bg-lilac",
    paths: ["M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z", "M18.5 16v4M16.5 18h4"],
  },
  placement_done: {
    motion: "animate-ach-target",
    bg: "bg-sky",
    paths: ["M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z", "M8 12.5l2.8 2.8L16 9.5"],
  },
};

export default function AchievementIcon({
  achievementKey,
  locked,
  wiggling,
  onWiggleEnd,
  compact = false,
}) {
  const icon = ICONS[achievementKey] ?? ICONS.placement_done;
  return (
    <span
      aria-hidden="true"
      className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl ${compact ? "short:h-10 short:w-10 short:rounded-xl max-[1439px]:h-10 max-[1439px]:w-10 max-[1439px]:rounded-xl max-[1439px]:short:h-9 max-[1439px]:short:w-9" : ""} ${icon.bg} ${locked ? "opacity-55" : ""}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        onAnimationEnd={(event) => {
          const done = icon.endsOn
            ? event.animationName === icon.endsOn
            : event.animationName.startsWith("ach-");
          if (done) {
            onWiggleEnd?.();
          }
        }}
        className={`h-6 w-6 origin-center stroke-ink ${wiggling && icon.motion ? icon.motion : ""}`}
        fill="none"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon.paths.map((d, i) => (
          <path
            key={d}
            d={d}
            className={
              wiggling && icon.pathMotions
                ? `origin-center [transform-box:fill-box] ${icon.pathMotions[i] ?? ""}`
                : undefined
            }
          />
        ))}
      </svg>
    </span>
  );
}
