import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

// Los mismos íconos del menú "Opciones" de la app (SafetyMenu): "Dejar de ser amigos" es el apretón
// de manos tachado; la raya lleva un borde del color del cuadrado para separarse de las manos.
const SLASH = "M3 3l18 18";
const ICONS = {
  unfriend: (
    <>
      <path d="m11 17 2 2a1 1 0 1 0 3-3" />
      <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" />
      <path d="m21 3 1 11h-2" />
      <path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" />
      <path d="M3 4h8" />
      <path d={SLASH} className="stroke-orange" strokeWidth="5" />
      <path d={SLASH} />
    </>
  ),
  block: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M5.6 5.6l12.8 12.8" />
    </>
  ),
  report: <path d="M5 21V4M5 4h12l-2 4 2 4H5" />,
};

// En el mismo orden que el menú de la app.
const ACTIONS = [
  { key: "unfriend", tile: "bg-orange" },
  { key: "block", tile: "bg-lilac" },
  { key: "report", tile: "bg-mustard" },
];

// "Seguridad primero": las tres acciones de seguridad, flotando como el resto de las tarjetas.
export default function LandingSafety() {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-330 flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row lg:pt-20">
      <div className="order-1 flex min-w-0 flex-col gap-5 tm-scroll-in lg:flex-1">
        <h2 className="font-display text-showcase font-black">
          <span className="text-hl-plum">{t("landing.safety.titleHighlight")}</span>
          {t("landing.safety.titleAfter")}
        </h2>
        <p className="max-w-135 text-2xl leading-snug text-text-muted">
          {t("landing.safety.text")}
        </p>
      </div>
      <div className="relative order-2 h-110 w-full max-w-140 min-w-0 tm-fit tm-scroll-in lg:flex-1">
        <ul className="absolute top-10 left-2 flex w-[min(470px,94%)] -rotate-3 flex-col gap-7.5 rounded-card bg-raised p-9.5 shadow-card tm-float-soft-a sm:left-7.5">
          {ACTIONS.map(({ key, tile }) => (
            <li key={key} className="flex items-center gap-4">
              <span
                className={`flex h-14.5 w-14.5 flex-none items-center justify-center rounded-tile text-ink ${tile}`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-7.5 w-7.5"
                >
                  {ICONS[key]}
                </svg>
              </span>
              <span className="font-display text-title font-extrabold sm:text-name">
                {t(`landing.safety.${key}`)}
              </span>
            </li>
          ))}
        </ul>
        <img
          src={CHARACTERS.vex}
          alt=""
          className="absolute right-0 bottom-14 h-auto w-32 rotate-12 tm-float-soft-b sm:-right-4 sm:w-52"
        />
      </div>
    </section>
  );
}
