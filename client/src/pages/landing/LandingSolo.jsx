import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

// "Sin compañero, sin problema": una tarjeta de repaso con la palabra y su traducción.
export default function LandingSolo() {
  const { t } = useI18n();
  return (
    <section className="relative mx-auto flex max-w-330 flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row">
      <div className="order-1 flex min-w-0 flex-col gap-5 tm-scroll-in lg:flex-1">
        <h2 className="font-display text-showcase font-black">
          {t("landing.solo.titleBefore")}
          <span className="text-hl-moss">{t("landing.solo.titleHighlight")}</span>
          {t("landing.solo.titleAfter")}
        </h2>
        <p className="max-w-135 text-2xl leading-snug text-text-muted">{t("landing.solo.text")}</p>
      </div>
      <div className="relative order-2 h-104 w-full max-w-140 min-w-0 tm-fit tm-scroll-in lg:flex-1">
        <div className="absolute top-10 left-0 flex h-47.5 w-75 -rotate-6 items-center justify-center rounded-card bg-raised shadow-card">
          <span lang="en" className="font-display text-card font-black">
            heartbroken
          </span>
        </div>
        <div className="absolute top-52.5 left-25 flex h-47.5 w-75 rotate-5 items-center justify-center rounded-card bg-mustard px-5 text-center text-ink shadow-card sm:left-32.5">
          <span lang="es" className="font-display text-name font-black">
            con el corazón roto
          </span>
        </div>
        <img
          src={CHARACTERS.vex}
          alt=""
          className="absolute top-0 right-0 h-auto w-32.5 rotate-18 sm:-right-10 sm:w-50"
        />
      </div>
    </section>
  );
}
