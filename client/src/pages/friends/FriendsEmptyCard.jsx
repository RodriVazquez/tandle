import { Link } from "react-router";
import Chevron from "../../components/Chevron.jsx";
import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

// Amigos vacío: tarjeta lila con Ode grande, qué va a aparecer acá y el camino a Descubrir.
// En celular ocupa el resto de la pantalla; en escritorio es la columna del centro.
export default function FriendsEmptyCard() {
  const { t } = useI18n();
  return (
    <div className="tm-card flex min-h-80 flex-1 flex-col bg-lilac p-6 md:h-[clamp(18rem,calc(100dvh-16rem),34rem)] md:min-h-0 md:flex-none md:p-10">
      <img
        src={CHARACTERS.ode}
        alt=""
        className="pointer-events-none absolute inset-x-0 top-7/20 mx-auto h-9/20 w-auto max-w-4/5 object-contain -rotate-8 tm-float-ode md:inset-x-auto md:right-[8%] md:mx-0"
      />
      <h2 className="relative font-display text-mid font-extrabold md:max-w-120 md:text-hero md:leading-[1.02]">
        {t("friends.emptyTitle")}
      </h2>
      <p className="relative mt-2 text-lg font-semibold">{t("friends.emptyBody")}</p>
      <Link
        to="/descubrir"
        className="tm-btn relative mt-auto w-fit border-2 border-mustard-edge bg-mustard bg-clip-padding text-ink"
      >
        {t("friends.goDiscover")}
        <Chevron />
      </Link>
    </div>
  );
}
