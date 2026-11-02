import { useI18n } from "../../i18n/index.jsx";
import { PERSONAJES } from "./landingAssets.js";

const ICON = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

// Botones de llamada de muestra: micrófono, colgar y cámara.
function CallButtons() {
  return (
    <div className="absolute inset-x-0 bottom-[18px] flex justify-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF7EE]">
        <svg aria-hidden="true" {...ICON} stroke="#1C0C1D">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      </span>
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-terracota">
        <svg aria-hidden="true" {...ICON} width={22} height={22} stroke="#FFF7EE">
          <path d="M3 14c5-4 13-4 18 0l-2 3-4-1.5v-2.5a9 9 0 0 0-6 0v2.5L5 17z" />
        </svg>
      </span>
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF7EE]">
        <svg aria-hidden="true" {...ICON} stroke="#1C0C1D">
          <rect x="2" y="6" width="13" height="12" rx="3" />
          <path d="M15 10l6-3v10l-6-3z" />
        </svg>
      </span>
    </div>
  );
}

// "Pasen a video cuando quieran": dos teléfonos en llamada.
export default function LandingVideo() {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-[1320px] flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row">
      <div className="lp-reveal lp-fit relative h-[503px] w-full min-w-0 max-w-[560px] lg:flex-1">
        {/* Teléfono 1 */}
        <div className="absolute left-2.5 top-5 flex h-[440px] w-[220px] [transform:rotate(-5deg)] items-center justify-center overflow-hidden rounded-[40px] border-[6px] border-[#0E050F] bg-lila">
          <img
            src={PERSONAJES.zeli}
            alt="Zeli"
            className="h-auto w-[150px] [transform:rotate(-4deg)]"
          />
          <CallButtons />
        </div>
        {/* Teléfono 2 */}
        <div className="absolute left-[200px] top-[50px] flex h-[440px] w-[220px] [transform:rotate(4deg)] items-center justify-center overflow-hidden rounded-[40px] border-[6px] border-[#0E050F] bg-miel sm:left-[240px]">
          <img
            src={PERSONAJES.ceri}
            alt="Ceri"
            className="h-auto w-[160px] [transform:rotate(3deg)]"
          />
          <CallButtons />
        </div>
      </div>
      <div className="lp-reveal flex min-w-0 lg:flex-1 flex-col gap-5">
        <h2 className="font-display text-[clamp(48px,6vw,92px)] font-black leading-[0.95] tracking-[-0.04em]">
          {t("landing.video.titleBefore")}
          <span className="text-terracota">{t("landing.video.titleHighlight")}</span>
          {t("landing.video.titleAfter")}
        </h2>
        <p className="max-w-[540px] text-2xl leading-snug text-suave">{t("landing.video.text")}</p>
      </div>
    </section>
  );
}
