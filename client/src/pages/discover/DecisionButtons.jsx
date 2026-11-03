import { useI18n } from "../../i18n/index.jsx";

// Pasar y Quiero practicar: los dos botones redondos de siempre. `dark`: la X rellena en oscuro
// (dentro de la tarjeta de escritorio, sobre el color del personaje). `onPage` (celular, fuera de la
// tarjeta): en modo oscuro la X pasa a crema, para que se vea sobre el fondo oscuro de la página.
export default function DecisionButtons({ onPass, onLike, dark = false, onPage = false }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-center gap-6">
      <button
        type="button"
        aria-label={t("discover.pass")}
        onClick={onPass}
        className={`group tm-press flex h-16 w-16 items-center justify-center rounded-full ${
          dark
            ? `bg-ink text-cream ${onPage ? "dark:bg-cream dark:text-ink" : ""}`
            : "border-2 border-outline hover:bg-surface"
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-6.5 w-6.5 group-hover:animate-x-shake"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      <button
        type="button"
        aria-label={t("discover.like")}
        onClick={onLike}
        className="group tm-press flex h-16 w-16 items-center justify-center rounded-full bg-terracotta text-cream"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-7 w-7 origin-bottom fill-current group-hover:animate-heart-hop"
        >
          <path d="M12 21C5 16 2.5 12.4 2.5 8.9 2.5 6.2 4.6 4 7.3 4c1.9 0 3.6 1 4.7 2.7C13.1 5 14.8 4 16.7 4c2.7 0 4.8 2.2 4.8 4.9 0 3.5-2.5 7.1-9.5 12.1z" />
        </svg>
      </button>
    </div>
  );
}
