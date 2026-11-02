import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

const ICON = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: "h-5 w-5",
};

// Botones de llamada de muestra: micrófono, colgar y cámara.
function CallButtons() {
  return (
    <div className="absolute inset-x-0 bottom-4.5 flex justify-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-cream text-ink">
        <svg aria-hidden="true" {...ICON}>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      </span>
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-terracotta text-cream">
        <svg aria-hidden="true" {...ICON}>
          <path d="M3 14c5-4 13-4 18 0l-2 3-4-1.5v-2.5a9 9 0 0 0-6 0v2.5L5 17z" />
        </svg>
      </span>
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-cream text-ink">
        <svg aria-hidden="true" {...ICON}>
          <rect x="2" y="6" width="13" height="12" rx="3" />
          <path d="M15 10l6-3v10l-6-3z" />
        </svg>
      </span>
    </div>
  );
}

const PHONE =
  "absolute flex h-110 w-55 items-center justify-center overflow-hidden rounded-[40px] border-6 border-ink";

// "Pasen a video cuando quieran": dos teléfonos en llamada.
export default function LandingVideo() {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-330 flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row">
      <div className="relative h-126 w-full max-w-140 min-w-0 tm-fit tm-scroll-in lg:flex-1">
        <div className={`${PHONE} top-5 left-2.5 -rotate-5 bg-lilac`}>
          <img src={CHARACTERS.zeli} alt="" className="h-auto w-37.5 -rotate-4" />
          <CallButtons />
        </div>
        <div className={`${PHONE} top-12.5 left-50 rotate-4 bg-mustard sm:left-60`}>
          <img src={CHARACTERS.ceri} alt="" className="h-auto w-40 rotate-3" />
          <CallButtons />
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-5 tm-scroll-in lg:flex-1">
        <h2 className="font-display text-showcase font-black">
          {t("landing.video.titleBefore")}
          <span className="text-terracotta">{t("landing.video.titleHighlight")}</span>
          {t("landing.video.titleAfter")}
        </h2>
        <p className="max-w-135 text-2xl leading-snug text-text-muted">{t("landing.video.text")}</p>
      </div>
    </section>
  );
}
