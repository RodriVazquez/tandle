import { useI18n } from "../../i18n/index.jsx";
import { PANTALLAS, PERSONAJES } from "./landingAssets.js";

const STEPS = [
  ["01", "text-miel", "border-t"],
  ["02", "text-terracota", "border-t"],
  ["03", "text-musgo", "border-y"],
];

// "Tres pasos y ya estás hablando": los pasos a la izquierda y dos teléfonos con capturas de la app.
export default function LandingSteps() {
  const { t } = useI18n();
  return (
    <section
      id="como"
      className="mx-auto flex max-w-[1320px] flex-col items-center gap-16 px-5 pb-32 pt-20 sm:px-8 lg:flex-row lg:pb-36 lg:pt-24"
    >
      <div className="lp-reveal flex min-w-0 lg:flex-1 flex-col gap-7">
        <h2 className="font-display text-[clamp(44px,6vw,92px)] font-black leading-[0.92] tracking-[-0.04em]">
          {t("landing.steps.title")}
        </h2>
        <ol className="mt-3">
          {STEPS.map(([number, color, border], i) => (
            <li key={number} className={`flex items-start gap-7 ${border} border-tinta/15 py-7`}>
              <span
                className={`min-w-[96px] font-display text-[64px] font-black leading-[0.85] tabular-nums ${color}`}
              >
                {number}
              </span>
              <div>
                <h3 className="mb-1.5 font-display text-[30px] font-extrabold tracking-tight">
                  {t(`landing.steps.${i + 1}.title`)}
                </h3>
                <p className="max-w-[400px] text-suave">{t(`landing.steps.${i + 1}.text`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Teléfonos */}
      <div className="lp-reveal lp-fit relative h-[640px] w-full max-w-[560px] min-w-0 lg:flex-1 sm:h-[760px] lg:h-[820px]">
        <img
          src={PERSONAJES.rue}
          alt="Rue"
          className="absolute right-0 top-5 h-auto w-[150px] [transform:rotate(12deg)] sm:w-[210px]"
        />
        <img
          src={PERSONAJES.ode}
          alt="Ode"
          className="absolute bottom-6 left-0 h-auto w-[160px] [transform:rotate(-10deg)] sm:-left-12 sm:w-[230px]"
        />
        <div className="absolute left-2 top-16 w-[220px] [transform:rotate(-5deg)] overflow-hidden rounded-[46px] border-[7px] border-[#0E050F] bg-[#0E050F] shadow-landing-phone sm:left-10 sm:w-[300px]">
          <img
            src={PANTALLAS.descubrir}
            alt={t("landing.steps.altDiscover")}
            className="block h-auto w-full"
          />
        </div>
        <div className="absolute left-[150px] top-40 w-[220px] [transform:rotate(4deg)] overflow-hidden rounded-[46px] border-[7px] border-[#0E050F] bg-[#0E050F] shadow-landing-phone sm:left-[250px] sm:top-[190px] sm:w-[300px]">
          <img
            src={PANTALLAS.sesion}
            alt={t("landing.steps.altSession")}
            className="block h-auto w-full"
          />
        </div>
      </div>
    </section>
  );
}
