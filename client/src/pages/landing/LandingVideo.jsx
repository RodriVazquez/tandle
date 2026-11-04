import { useI18n } from "../../i18n/index.jsx";
import MockCall from "./MockCall.jsx";
import MockPhone from "./MockPhone.jsx";

// "Pasen a video cuando quieran": la videollamada de la app vista desde los dos teléfonos (cada uno
// ve al otro en grande y a sí mismo en la vista previa).
export default function LandingVideo() {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-330 flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row">
      <div className="relative h-130 w-full max-w-140 min-w-0 tm-fit tm-scroll-in sm:h-160 lg:flex-1">
        <MockPhone label={t("landing.video.alt")} className="top-2 left-2.5 -rotate-5">
          <MockCall name={t("landing.mock.partner")} partner="zeli" me="auri" />
        </MockPhone>
        <MockPhone
          label={t("landing.video.altPartner")}
          className="top-14 left-42 rotate-4 sm:left-64"
        >
          <MockCall name={t("landing.mock.me")} partner="auri" me="zeli" micOff />
        </MockPhone>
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
