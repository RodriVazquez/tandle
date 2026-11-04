import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";
import DecisionButtons from "../discover/DecisionButtons.jsx";
import { MockTabBar } from "./MockPhone.jsx";

// Pantalla Descubrir en celular (DiscoverMobile): título y "Filtros", la tarjeta de la persona con
// su personaje, nombre, edad y ciudad, los botones de pasar y quiero practicar y la barra de abajo.
export default function MockDiscover() {
  const { t } = useI18n();
  return (
    <div className="flex h-full flex-col gap-4 bg-bg px-4 pt-6 text-text">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <p className="tm-title">{t("nav.discover")}</p>
        <span className="flex min-h-11 items-center gap-2 rounded-2xl border-2 border-outline px-3.5 font-bold">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          >
            <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
            <circle cx="15" cy="7" r="2" />
            <circle cx="9" cy="17" r="2" />
          </svg>
          {t("discover.filters")}
        </span>
      </div>
      <div className="tm-card flex aspect-[3/4] flex-col justify-end bg-mustard p-6">
        <img
          src={CHARACTERS.auri}
          alt=""
          className="absolute top-[7%] left-1/2 h-[58%] max-w-[86%] -translate-x-1/2 -rotate-3 object-contain"
        />
        <div className="relative flex flex-col gap-1">
          <p className="font-display text-[44px] leading-none font-extrabold tracking-tight">
            {t("landing.mock.candidate")}
          </p>
          <p className="pl-1 text-base font-semibold opacity-75">
            {t("landing.mock.candidateCity")}
          </p>
        </div>
      </div>
      <DecisionButtons dark onPage />
      <MockTabBar active="/descubrir" />
    </div>
  );
}
