// Botón de enviar de los chats: círculo naranja con la flecha hacia arriba. `square`: rectángulo
// redondeado con el avión de papel (sesión en escritorio); `small`: el mismo, de 48 px (celular).
export default function SendButton({ label, disabled, square = false, small = false }) {
  return (
    <button
      type="submit"
      aria-label={label}
      disabled={disabled}
      className={`tm-press flex shrink-0 items-center justify-center bg-orange text-ink ${
        small
          ? "h-12 w-12 rounded-2xl"
          : square
            ? "h-14 w-20 rounded-2xl"
            : "h-14 w-14 rounded-full"
      }`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={small ? "h-5.5 w-5.5" : "h-6.5 w-6.5"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {square || small ? (
          <path d="M21 3 3 10.5l7 2.5 2.5 7L21 3ZM10 13l4-4" />
        ) : (
          <path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" />
        )}
      </svg>
    </button>
  );
}
