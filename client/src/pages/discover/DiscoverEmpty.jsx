import { Link } from "react-router";
import Chevron from "../../components/Chevron.jsx";
import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

// Descubrir sin nadie nuevo: tarjeta lila con Ode al costado y el camino a Practicar.
export default function DiscoverEmpty() {
  const { t } = useI18n();
  return (
    <div className="tm-card -top-14 my-auto flex min-h-127 flex-col short:top-0 short:min-h-99 gap-2 bg-lilac p-6 md:top-0 md:my-0 md:min-h-120 md:p-9">
      <img
        src={CHARACTERS.ode}
        alt=""
        className="pointer-events-none absolute -right-9 -bottom-11 w-52 -rotate-8 tm-float-ode md:-right-12 md:-bottom-12"
      />
      <h2 className="relative font-display text-mid font-extrabold">
        <span className="mb-2 block">{t("discover.emptyOops")}</span>
        {t("discover.emptyTitle")}
      </h2>
      <p className="relative max-w-60 text-lg font-semibold">{t("discover.empty")}</p>
      <Link
        to="/practicar"
        className="tm-btn relative mt-auto w-fit border-2 border-mustard-edge bg-mustard bg-clip-padding text-ink"
      >
        {t("discover.practice")}
        <Chevron />
      </Link>
    </div>
  );
}
