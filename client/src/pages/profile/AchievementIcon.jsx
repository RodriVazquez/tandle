// Ícono de línea de cada logro sobre un cuadrado pastel (atenuado si está bloqueado).
const ICONS = {
  first_match: {
    bg: "bg-mustard",
    paths: [
      "M12 20.5C5 15.5 3 12 3 8.8 3 6.4 4.8 4.6 7.1 4.6c1.9 0 3.7 1.1 4.9 3 1.2-1.9 3-3 4.9-3C19.2 4.6 21 6.4 21 8.8c0 3.2-2 6.7-9 11.7z",
    ],
  },
  first_session: {
    bg: "bg-lilac",
    paths: [
      "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z",
    ],
  },
  first_extended_session: {
    bg: "bg-sky",
    paths: ["M19.5 13.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z", "M12 9.5v4l2.5 1.5M9.5 3h5"],
  },
  streak_3: {
    bg: "bg-orange",
    paths: [
      "M12 2.5c.5 3.5 5.5 6 5.5 11.5a5.5 5.5 0 0 1-11 0c0-2.2 1-3.8 2.2-5 .3 1.5 1 2.3 2 2.6C9.8 8 10.8 4.5 12 2.5z",
    ],
  },
  streak_7: {
    bg: "bg-sage",
    paths: [
      "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8.5 20h7",
    ],
  },
  flashcards_50: {
    bg: "bg-mustard",
    paths: [
      "M6 7h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z",
      "M8 4h10a2 2 0 0 1 2 2v11",
    ],
  },
  first_ai_session: {
    bg: "bg-lilac",
    paths: ["M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z", "M18.5 16v4M16.5 18h4"],
  },
  placement_done: {
    bg: "bg-sky",
    paths: ["M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z", "M8 12.5l2.8 2.8L16 9.5"],
  },
};

export default function AchievementIcon({ achievementKey, locked, wiggling, onWiggleEnd }) {
  const icon = ICONS[achievementKey] ?? ICONS.placement_done;
  return (
    <span
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.animationName === "icon-wiggle") {
          onWiggleEnd?.();
        }
      }}
      className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl ${
        wiggling ? "animate-icon-wiggle" : ""
      } ${icon.bg} ${locked ? "opacity-55" : ""}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-6 w-6 stroke-ink"
        fill="none"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon.paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    </span>
  );
}
