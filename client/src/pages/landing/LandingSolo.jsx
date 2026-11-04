import { useI18n } from "../../i18n/index.jsx";
import MockFlash from "./MockFlash.jsx";

// "Sin compañero, sin problema": la tarjeta de repaso de la app, que se puede usar (mostrar la
// respuesta, calificarla y pasar a la siguiente).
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
      <div className="order-2 w-full max-w-140 min-w-0 py-6 tm-fit tm-scroll-in lg:flex-1">
        <div className="tm-float-soft-a">
          <MockFlash className="h-94 -rotate-2" />
        </div>
      </div>
    </section>
  );
}
