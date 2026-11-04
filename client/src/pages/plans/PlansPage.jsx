import { useState } from "react";
import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import SiteFooter from "../../components/SiteFooter.jsx";
import SiteHeader from "../../components/SiteHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import BackToTop from "../landing/BackToTop.jsx";
import useScrollIn from "../landing/useScrollIn.js";
import LanguageRow from "./LanguageRow.jsx";
import PlanCompare from "./PlanCompare.jsx";
import PlusPerks from "./PlusPerks.jsx";
import PlusRequestDialog from "./PlusRequestDialog.jsx";

export const route = { path: "/planes", layout: "bare", guard: "public" };

// Planes (Free y Plus), con el estilo de la landing: inicio con título grande y una tarjeta celeste
// con Eden, la fila de idiomas, el cuadro comparativo y las ventajas de Plus. No hay pagos: "Quiero
// Plus" abre un formulario y el equipo activa el plan a mano.
export default function PlansPage() {
  const { t } = useI18n();
  const root = useScrollIn();
  const [asking, setAsking] = useState(false);
  return (
    <div ref={root} className="min-h-dvh overflow-x-clip bg-bg text-lg text-text">
      <SiteHeader />
      <main>
        <section className="mx-auto flex max-w-330 flex-col gap-8 px-5 pt-8 pb-6 sm:px-8 lg:flex-row lg:items-stretch lg:gap-10 lg:pt-12">
          <div className="flex min-w-0 flex-col justify-center gap-6 tm-scroll-in lg:flex-1">
            <h1 className="font-display text-showcase font-black">
              {t("plans.hero.titleBefore")}
              <span className="text-hl-orange">{t("plans.hero.titleHighlight")}</span>
              {t("plans.hero.titleAfter")}
            </h1>
            <p className="max-w-135 text-2xl leading-snug text-text-muted">
              {t("plans.hero.text")}
            </p>
          </div>
          {/* El personaje va debajo del texto (no encima): asoma por el borde de abajo y nunca lo tapa. */}
          <div
            data-theme="light"
            className="tm-card flex min-w-0 flex-col justify-between gap-2 bg-sky px-7 pt-8 tm-scroll-in sm:px-10 sm:pt-10 lg:flex-1"
          >
            <p className="font-display text-[clamp(40px,4.6vw,72px)] leading-[0.92] font-black tracking-[-0.05em] whitespace-pre-line">
              {t("plans.hero.card")}
            </p>
            <PokeImage
              src={CHARACTERS.eden}
              className="-mr-4 -mb-[18%] h-auto w-[55%] max-w-75 -rotate-6 self-end tm-float-soft-a"
            />
          </div>
        </section>

        <LanguageRow />
        <PlanCompare onWantPlus={() => setAsking(true)} />
        <PlusPerks />
        <BackToTop />
      </main>
      <SiteFooter />
      {asking && <PlusRequestDialog onClose={() => setAsking(false)} />}
    </div>
  );
}
