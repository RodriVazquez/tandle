import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";
import MockDiscover from "./MockDiscover.jsx";
import MockPhone from "./MockPhone.jsx";
import MockSession from "./MockSession.jsx";

const STEPS = [
  { number: "01", color: "text-mustard" },
  { number: "02", color: "text-terracotta" },
  { number: "03", color: "text-hl-moss" },
];

// "Tres pasos y ya estás hablando": los pasos a la izquierda y dos teléfonos con pantallas de la app
// (Descubrir y la sesión), armadas en código: siguen el tema claro u oscuro de la página.
export default function LandingSteps() {
  const { t } = useI18n();
  return (
    <section
      id="como"
      className="mx-auto flex max-w-330 flex-col items-center gap-16 px-5 pt-20 pb-32 sm:px-8 lg:flex-row lg:pt-24 lg:pb-36"
    >
      <div className="flex min-w-0 flex-col gap-7 tm-scroll-in lg:flex-1">
        <h2 className="font-display text-showcase font-black">{t("landing.steps.title")}</h2>
        <ol className="mt-3 border-b border-border">
          {STEPS.map(({ number, color }, i) => (
            <li key={number} className="flex items-start gap-7 border-t border-border py-7">
              <span
                className={`min-w-24 font-display text-display font-black tabular-nums ${color}`}
              >
                {number}
              </span>
              <div>
                <h3 className="mb-1.5 font-display text-title font-extrabold">
                  {t(`landing.steps.${i + 1}.title`)}
                </h3>
                <p className="max-w-100 text-text-muted">{t(`landing.steps.${i + 1}.text`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="relative h-160 w-full max-w-140 min-w-0 tm-fit tm-scroll-in sm:h-190 lg:h-205 lg:flex-1">
        <img
          src={CHARACTERS.rue}
          alt=""
          className="absolute top-5 right-0 h-auto w-37.5 rotate-12 sm:w-52.5"
        />
        <img
          src={CHARACTERS.ode}
          alt=""
          className="absolute bottom-6 left-0 h-auto w-40 -rotate-10 sm:-left-12 sm:w-57.5"
        />
        <MockPhone
          label={t("landing.steps.altDiscover")}
          className="top-16 left-2 -rotate-5 sm:left-10"
        >
          <MockDiscover />
        </MockPhone>
        <MockPhone
          label={t("landing.steps.altSession")}
          className="top-40 left-37.5 rotate-4 sm:top-47.5 sm:left-62.5"
        >
          <MockSession />
        </MockPhone>
      </div>
    </section>
  );
}
