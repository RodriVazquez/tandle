import { useI18n } from "../../i18n/index.jsx";

// Etapas del proyecto, cada una con su color pastel.
const STEPS = [
  { key: "idea", color: "bg-mustard" },
  { key: "identity", color: "bg-lilac" },
  { key: "design", color: "bg-sky" },
  { key: "profiles", color: "bg-sage" },
  { key: "chat", color: "bg-orange" },
  { key: "practice", color: "bg-terracotta" },
];

// "De una idea a una experiencia": el texto centrado arriba y, debajo, una línea de tiempo con las
// seis etapas, cada una con su número en un círculo de color sobre una franja suave que las une y el
// nombre debajo. Al pasar el cursor por una etapa, su bolita salta y crece un poco con un rebote.
// En celular y tablet, las etapas van en columna o en grilla, sin la franja.
export default function AboutJourney() {
  const { t } = useI18n();
  return (
    <section
      aria-labelledby="about-journey"
      className="mx-auto max-w-330 px-5 py-12 sm:px-8 lg:py-16"
    >
      <div className="flex flex-col gap-12">
        <div className="mx-auto flex max-w-200 min-w-0 flex-col items-center gap-5 text-center tm-scroll-in">
          <h2
            id="about-journey"
            className="font-display text-mid font-black text-balance sm:text-hero"
          >
            {t("about.journey.titleBefore")}
            <span className="text-hl-orange">{t("about.journey.titleHighlight")}</span>
          </h2>
          <p className="max-w-150 text-xl leading-snug text-text-muted">
            {t("about.journey.text1")}
          </p>
          <p className="max-w-150 text-xl leading-snug text-text-muted">
            {t("about.journey.text2")}
          </p>
        </div>
        <ol className="relative grid gap-6 tm-scroll-in sm:grid-cols-3 lg:grid-cols-6 lg:gap-3">
          <span
            aria-hidden="true"
            className="absolute top-7 right-[8%] left-[8%] hidden h-2 rounded-full bg-surface lg:block"
          />
          {STEPS.map(({ key, color }, i) => (
            <li
              key={key}
              className="group relative flex cursor-default items-center gap-4 lg:flex-col lg:text-center"
            >
              <span
                data-theme="light"
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full font-display text-xl font-black text-ink shadow-card ring-6 ring-bg transition-[translate,scale,box-shadow] duration-500 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover:-translate-y-2 group-hover:scale-120 group-hover:shadow-[var(--tm-shadow-lift)] ${color}`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="font-display text-lg leading-tight font-extrabold text-balance transition-[translate] duration-500 ease-[cubic-bezier(.34,1.56,.64,1)] lg:group-hover:translate-y-1">
                {t(`about.journey.steps.${key}`)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
