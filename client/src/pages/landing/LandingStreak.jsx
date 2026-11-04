import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";
import { MockAchievement, MockStreak } from "./MockCards.jsx";

// "Tu racha, día a día": la racha de la app (el contador de arriba y su ventanita con 6 días
// seguidos) y un logro desbloqueado, como se ve en el perfil.
export default function LandingStreak() {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-330 flex-col items-center gap-12 px-5 py-12 sm:px-8 lg:flex-row">
      <div className="relative h-124 w-full max-w-150 sm:h-136 min-w-0 tm-fit tm-scroll-in lg:flex-1">
        <div className="absolute top-0 left-26 sm:left-56 sm:[zoom:1.1]">
          <MockStreak className="rotate-4 tm-float-soft-a" />
        </div>
        <div className="absolute top-80 left-2 w-85 sm:left-16 sm:[zoom:1.15]">
          <MockAchievement className="-rotate-4 tm-float-soft-b" />
        </div>
        <img
          src={CHARACTERS.eden}
          alt=""
          className="absolute top-2.5 -left-4 h-auto w-28 -rotate-10 sm:left-0 sm:w-60"
        />
      </div>
      <div className="flex min-w-0 flex-col gap-5 tm-scroll-in lg:flex-1">
        <h2 className="font-display text-showcase font-black">
          {t("landing.streak.titleBefore")}
          <span className="text-orange">{t("landing.streak.titleHighlight")}</span>
          {t("landing.streak.titleAfter")}
        </h2>
        <p className="max-w-135 text-2xl leading-snug text-text-muted">
          {t("landing.streak.text")}
        </p>
      </div>
    </section>
  );
}
