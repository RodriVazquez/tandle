// Botón de enviar de los chats: cuadrado naranja con la flecha hacia arriba.
export default function SendButton({ label, disabled }) {
  return (
    <button
      type="submit"
      aria-label={label}
      disabled={disabled}
      className="tm-press flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-orange text-ink"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-6.5 w-6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" />
      </svg>
    </button>
  );
}
