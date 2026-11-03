import { Link } from "react-router";
import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import SiteHeader from "../../components/SiteHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import useScrollIn from "../landing/useScrollIn.js";
import LanguageRow from "./LanguageRow.jsx";
import PlanCompare from "./PlanCompare.jsx";
import PlusPerks from "./PlusPerks.jsx";

export const route = { path: "/planes", layout: "bare", guard: "public" };

// Planes (Free y Plus), con el estilo de la landing: inicio con título grande y personajes, la fila
// de idiomas, el cuadro comparativo, las ventajas de Plus intercaladas con dibujitos y un cierre.
// No hay pagos: el botón de Plus lleva a Contacto (lo activa el equipo).
export default function PlansPage() {
  const { t } = useI18n();
  const root = useScrollIn();
  return (
    <div ref={root} className="min-h-dvh overflow-x-clip bg-bg text-lg text-text">
      <SiteHeader active="plans" />
      <main>
        <section className="mx-auto flex max-w-330 flex-col items-center gap-10 px-5 pt-8 pb-6 sm:px-8 lg:flex-row lg:pt-14">
          <div className="flex min-w-0 flex-col gap-6 tm-scroll-in lg:flex-1">
            <h1 className="font-display text-showcase font-black">
              {t("plans.hero.titleBefore")}
              <span className="text-hl-moss">{t("plans.hero.titleHighlight")}</span>
              {t("plans.hero.titleAfter")}
            </h1>
            <p className="max-w-135 text-2xl leading-snug text-text-muted">{t("plans.hero.text")}</p>
          </div>
          <div aria-hidden="true" className="relative h-72 w-full max-w-110 tm-fit tm-scroll-in lg:h-96">
            <PokeImage
              src={CHARACTERS.eden}
              className="absolute bottom-0 left-4 h-auto w-44 -rotate-6 tm-float-soft-a lg:w-60"
            />
            <PokeImage
              src={CHARACTERS.fenn}
              className="absolute right-6 bottom-6 h-auto w-32 rotate-8 tm-float-soft-b lg:w-44"
            />
            <span className="absolute top-2 right-16 rounded-3xl rounded-bl-md bg-mustard px-6 py-3 font-display text-3xl font-extrabold text-ink shadow-card -rotate-6 tm-float-hello">
              {t("plans.plus.name")}
            </span>
          </div>
        </section>

        <LanguageRow />
        <PlanCompare />
        <PlusPerks />

        <section className="mx-auto flex max-w-330 flex-col items-center gap-5 px-5 pt-8 pb-24 text-center tm-scroll-in sm:flex-row sm:justify-center sm:gap-8 sm:px-8 sm:text-left">
          <h2 className="tm-title">{t("plans.cta.text")}</h2>
          <Link to="/faq" className="tm-btn min-h-12 bg-mustard px-6 text-base text-ink">
            {t("plans.cta.button")}
          </Link>
        </section>
      </main>
    </div>
  );
}
