// Piezas de los filtros de Descubrir (fichas y grupos), que usa la ventana de filtros.
export const LEVELS = ["beginner", "intermediate", "advanced"];
// Idiomas que todavía no se pueden practicar: se muestran desactivados, como adelanto.
export const SOON_LANGUAGES = ["fr", "it", "pt"];

// `large`: chips más grandes (ventana de filtros en celular).
export function Chip({
  selected,
  disabled,
  onClick,
  children,
  title,
  large = false,
  dashed = false,
}) {
  return (
    <button
      type="button"
      aria-pressed={disabled || dashed ? undefined : selected}
      disabled={disabled}
      title={title}
      onClick={onClick}
      className={`border-2 font-bold transition-colors duration-150 ease-out ${
        large
          ? "min-h-11 rounded-xl px-4 text-base"
          : "min-h-9 rounded-lg px-3 text-sm short:min-h-7 short:px-2 short:text-xs max-[1439px]:min-h-8 max-[1439px]:px-2.5"
      } ${dashed ? "border-dashed" : ""} ${
        selected
          ? "border-primary-strong bg-primary-strong text-on-primary"
          : "border-outline hover:bg-surface"
      } ${disabled ? "cursor-not-allowed opacity-45" : ""}`}
    >
      {children}
    </button>
  );
}

export function Group({ label, children }) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend className="mb-2 text-sm font-bold text-text-muted short:mb-1 short:text-xs">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2 short:gap-1.5">{children}</div>
    </fieldset>
  );
}
