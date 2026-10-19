// Avatares predefinidos: SVG inline con formas simples y colores de los tokens del tema.
// Cada forma es [elemento, atributos, clase de relleno].
const EYES = [
  ["circle", { cx: 26, cy: 32, r: 3.5 }, "fill-text"],
  ["circle", { cx: 38, cy: 32, r: 3.5 }, "fill-text"],
];
const SNOUT = [["ellipse", { cx: 32, cy: 41, rx: 7, ry: 5 }, "fill-surface"]];
const NOSE = [["circle", { cx: 32, cy: 39, r: 2.5 }, "fill-text"]];
const FACE = (cls) => [["circle", { cx: 32, cy: 35, r: 20 }, cls]];

const ROUND_EARS = (cls) => [
  ["circle", { cx: 16, cy: 18, r: 8 }, cls],
  ["circle", { cx: 48, cy: 18, r: 8 }, cls],
];
const POINTY_EARS = (cls) => [
  ["path", { d: "M12 26 L18 6 L28 18 Z" }, cls],
  ["path", { d: "M52 26 L46 6 L36 18 Z" }, cls],
];

const SHAPES = {
  fox: [...POINTY_EARS("fill-accent"), ...FACE("fill-accent"), ...SNOUT, ...EYES, ...NOSE],
  owl: [
    ["path", { d: "M14 20 L20 8 L26 18 Z M50 20 L44 8 L38 18 Z" }, "fill-text-muted"],
    ...FACE("fill-text-muted"),
    ["circle", { cx: 25, cy: 32, r: 8 }, "fill-surface"],
    ["circle", { cx: 39, cy: 32, r: 8 }, "fill-surface"],
    ...EYES,
    ["path", { d: "M29 40 L35 40 L32 46 Z" }, "fill-accent"],
  ],
  cat: [...POINTY_EARS("fill-status-offline"), ...FACE("fill-status-offline"), ...EYES, ...NOSE],
  dog: [
    ["ellipse", { cx: 14, cy: 30, rx: 7, ry: 13 }, "fill-text-muted"],
    ["ellipse", { cx: 50, cy: 30, rx: 7, ry: 13 }, "fill-text-muted"],
    ...FACE("fill-accent"),
    ...SNOUT,
    ...EYES,
    ...NOSE,
  ],
  panda: [
    ...ROUND_EARS("fill-text"),
    ...FACE("fill-surface"),
    ["ellipse", { cx: 25, cy: 32, rx: 6, ry: 7 }, "fill-text"],
    ["ellipse", { cx: 39, cy: 32, rx: 6, ry: 7 }, "fill-text"],
    ["circle", { cx: 25, cy: 32, r: 2 }, "fill-surface"],
    ["circle", { cx: 39, cy: 32, r: 2 }, "fill-surface"],
    ...NOSE,
  ],
  koala: [
    ["circle", { cx: 13, cy: 24, r: 11 }, "fill-status-offline"],
    ["circle", { cx: 51, cy: 24, r: 11 }, "fill-status-offline"],
    ...FACE("fill-status-offline"),
    ...EYES,
    ["ellipse", { cx: 32, cy: 40, rx: 5, ry: 7 }, "fill-text"],
  ],
  penguin: [
    ...FACE("fill-text"),
    ["ellipse", { cx: 32, cy: 39, rx: 14, ry: 15 }, "fill-surface"],
    ...EYES,
    ["path", { d: "M28 39 L36 39 L32 45 Z" }, "fill-accent"],
  ],
  rabbit: [
    ["ellipse", { cx: 23, cy: 12, rx: 5, ry: 13 }, "fill-border"],
    ["ellipse", { cx: 41, cy: 12, rx: 5, ry: 13 }, "fill-border"],
    ...FACE("fill-border"),
    ...EYES,
    ["circle", { cx: 32, cy: 40, r: 2.5 }, "fill-accent"],
  ],
  bear: [...ROUND_EARS("fill-text-muted"), ...FACE("fill-text-muted"), ...SNOUT, ...EYES, ...NOSE],
  tiger: [
    ...ROUND_EARS("fill-accent"),
    ...FACE("fill-accent"),
    [
      "path",
      { d: "M32 15 L29 24 L35 24 Z M14 33 L22 35 L14 37 Z M50 33 L42 35 L50 37 Z" },
      "fill-text",
    ],
    ...SNOUT,
    ...EYES,
    ...NOSE,
  ],
  frog: [
    ["circle", { cx: 22, cy: 20, r: 9 }, "fill-status-available"],
    ["circle", { cx: 42, cy: 20, r: 9 }, "fill-status-available"],
    ["ellipse", { cx: 32, cy: 38, rx: 22, ry: 17 }, "fill-status-available"],
    ["circle", { cx: 22, cy: 20, r: 4 }, "fill-text"],
    ["circle", { cx: 42, cy: 20, r: 4 }, "fill-text"],
    ["path", { d: "M22 42 Q32 49 42 42" }, "fill-none stroke-text"],
  ],
  whale: [
    ["path", { d: "M26 10 Q32 18 32 18 Q32 18 38 10" }, "fill-none stroke-primary"],
    ...FACE("fill-primary"),
    ["ellipse", { cx: 32, cy: 44, rx: 15, ry: 8 }, "fill-surface"],
    ...EYES,
  ],
};

const SIZES = { sm: "h-10 w-10", md: "h-14 w-14", lg: "h-24 w-24" };

function PresetSvg({ preset, label, decorative, sizeClass }) {
  const shapes = SHAPES[preset] ?? SHAPES.fox;
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${sizeClass} shrink-0 rounded-full bg-bg`}
      role="img"
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? "true" : undefined}
    >
      <title>{decorative ? "" : label}</title>
      {shapes.map(([Element, attrs, cls], index) => (
        <Element
          // biome-ignore lint/suspicious/noArrayIndexKey: las formas son estáticas y no se reordenan.
          key={index}
          {...attrs}
          className={cls}
          strokeWidth={cls.includes("stroke") ? 2.5 : undefined}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

// `decorative` oculta la imagen a lectores de pantalla cuando el control que la contiene ya tiene nombre.
export default function Avatar({
  preset,
  hasPhoto,
  userId,
  label,
  size = "md",
  decorative = false,
}) {
  const sizeClass = SIZES[size] ?? SIZES.md;
  if (hasPhoto && userId) {
    return (
      <img
        src={`/api/users/${userId}/avatar`}
        alt={decorative ? "" : label}
        className={`${sizeClass} shrink-0 rounded-full object-cover`}
      />
    );
  }
  return <PresetSvg preset={preset} label={label} decorative={decorative} sizeClass={sizeClass} />;
}

export const AVATAR_KEYS = Object.keys(SHAPES);
