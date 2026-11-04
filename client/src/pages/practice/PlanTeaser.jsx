import { Link } from "react-router";
import { useI18n } from "../../i18n/index.jsx";

// Aviso del plan Plus: borde punteado, candado, qué amplía y un link a Planes, donde se pide (no hay
// pagos: el equipo lo activa a mano). No se muestra a quien ya es Plus.
export default function PlanTeaser({ plan }) {
  const { t } = useI18n();
  if (plan === "plus") {
    return null;
  }
  return (
    <section className="flex h-full flex-col items-start gap-2.5 rounded-tile border-2 border-dashed border-outline/60 p-5">
      <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
          <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
        </svg>
        {t("practice.planTitle")}
      </h2>
      <p className="text-text-muted">{t("practice.planPitch")}</p>
      <Link
        to="/planes"
        className="tm-btn mt-auto min-h-11 border-2 border-outline px-4 text-sm hover:bg-surface"
      >
        {t("practice.planCta")}
      </Link>
    </section>
  );
}
