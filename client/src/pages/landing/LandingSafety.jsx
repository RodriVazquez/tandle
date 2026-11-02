import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

const ICONS = {
  block: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M5.6 5.6l12.8 12.8" />
    </>
  ),
  report: <path d="M5 21V4M5 4h12l-2 4 2 4H5" />,
  unfriend: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
};

const ACTIONS = [
  { key: "block", tile: "bg-lilac" },
  { key: "report", tile: "bg-mustard" },
  { key: "unfriend", tile: "bg-orange" },
];

// "Seguridad primero": las tres acciones de seguridad.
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
      <div className="relative order-2 h-97.5 w-full max-w-140 min-w-0 tm-fit tm-scroll-in lg:flex-1">
        <ul className="absolute top-10 left-2 flex w-[min(470px,94%)] -rotate-3 flex-col gap-7.5 rounded-card bg-raised p-9.5 shadow-card sm:left-7.5">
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
          src={CHARACTERS.ode}
          alt=""
          className="absolute -top-15 right-0 h-auto w-42.5 rotate-26 sm:-right-6 sm:w-67.5"
        />
      </div>
    </section>
  );
}
