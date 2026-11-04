import { Link } from "react-router";
import { useI18n } from "../../i18n/index.jsx";

// Qué incluye cada plan. `true` = incluido; un texto = el límite de ese plan (clave de i18n).
const FEATURES = [
  { key: "matching", free: true, plus: true },
  { key: "sessions", free: true, plus: true },
  { key: "flashcards", free: true, plus: true },
  { key: "tutor", free: "plans.compare.values.tutorFree", plus: "plans.compare.values.tutorPlus" },
  {
    key: "translations",
    free: "plans.compare.values.translationsFree",
    plus: "plans.compare.values.translationsPlus",
  },
  {
    key: "suggestions",
    free: "plans.compare.values.suggestionsFree",
    plus: "plans.compare.values.suggestionsPlus",
  },
];

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="mt-0.5 h-5 w-5 shrink-0 text-success"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

function FeatureList({ plan }) {
  const { t } = useI18n();
  return (
    <ul className="flex flex-col gap-3.5">
      {FEATURES.map((feature) => {
        const value = feature[plan];
        return (
          <li key={feature.key} className="flex items-start gap-3">
            <CheckIcon />
            <span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-semibold">{t(`plans.compare.features.${feature.key}`)}</span>
              {value !== true && (
                <span
                  className={`text-base font-extrabold ${plan === "plus" ? "text-hl-plum" : "text-text-muted"}`}
                >
                  {t(value)}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// Al pasar el cursor, la tarjeta crece un poco. Va en la tarjeta de adentro porque la de afuera ya
// usa `transform` para aparecer al hacer scroll.
const GROW =
  "h-full transition-[scale,box-shadow] duration-400 ease-[cubic-bezier(.34,1.56,.64,1)] hover:scale-[1.04] hover:shadow-[var(--tm-shadow-lift)] motion-reduce:hover:scale-100";

// Cuadro comparativo (como el de Duolingo Super): Free en una tarjeta blanca y Plus resaltada con
// borde mostaza y un sello, las dos del mismo alto. Debajo de cada una, su botón. `onWantPlus` abre el
// formulario para pedir Plus.
export default function PlanCompare({ onWantPlus }) {
  const { t } = useI18n();
  return (
    <section
      aria-labelledby="plans-compare"
      className="mx-auto max-w-250 px-5 py-12 sm:px-8 lg:py-16"
    >
      <h2
        id="plans-compare"
        className="mb-10 text-center font-display text-mid font-black tm-scroll-in"
      >
        {t("plans.compare.title")}
      </h2>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="tm-scroll-in">
          <article
            className={`flex flex-col gap-6 rounded-card bg-raised p-7 shadow-card sm:p-9 ${GROW}`}
          >
            <header>
              <h3 className="tm-title">{t("plans.free.name")}</h3>
              <p className="mt-2 text-text-muted">{t("plans.free.tagline")}</p>
            </header>
            <FeatureList plan="free" />
            <Link to="/registro" className="tm-btn mt-auto min-h-13 border-2 border-text text-base">
              {t("plans.free.cta")}
            </Link>
          </article>
        </div>

        <div className="tm-scroll-in">
          <article
            className={`relative flex flex-col gap-6 rounded-card border-[3px] border-mustard bg-raised p-7 shadow-card sm:p-9 ${GROW}`}
          >
            <span
              aria-hidden="true"
              className="absolute -top-4 -right-3 flex h-11 w-11 rotate-12 items-center justify-center rounded-full bg-terracotta text-cream shadow-card"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </span>
            <header>
              <h3 className="tm-title">{t("plans.plus.name")}</h3>
              <p className="mt-2 text-text-muted">{t("plans.plus.tagline")}</p>
            </header>
            <FeatureList plan="plus" />
            <button
              type="button"
              onClick={onWantPlus}
              aria-haspopup="dialog"
              className="tm-btn mt-auto min-h-13 bg-mustard text-base text-ink"
            >
              {t("plans.plus.cta")}
            </button>
          </article>
        </div>
      </div>
      <p className="mt-6 text-center text-base text-text-muted">
        {t("plans.compare.note")} {t("plans.compare.faqBefore")}
        <Link to="/faq" className="font-extrabold text-text no-underline hover:text-text-muted">
          {t("plans.compare.faqLink")}
        </Link>
        .
      </p>
    </section>
  );
}
