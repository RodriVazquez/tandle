import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import { useI18n } from "../../i18n/index.jsx";

const CARDS = [
  { key: "mission", tile: "bg-sky", character: "rue", place: "-right-6 -bottom-10 rotate-8" },
  { key: "vision", tile: "bg-lilac", character: "zeli", place: "-right-4 -bottom-8 -rotate-6" },
];

// "Nuestra misión y visión": el título centrado, dos tarjetas pastel (misión y visión) con un
// personaje asomando desde abajo, y la frase de cierre en una franja mostaza con Fenn.
// data-theme="light": las tarjetas pastel se ven igual en modo oscuro.
export default function AboutMission() {
  const { t } = useI18n();
  return (
    <section
      aria-labelledby="about-mission"
      className="mx-auto max-w-330 px-5 py-12 sm:px-8 lg:py-16"
    >
      <h2
        id="about-mission"
        className="mb-10 text-center font-display text-mid font-black tm-scroll-in sm:text-hero"
      >
        {t("about.mission.titleBefore")}
        <span className="text-hl-plum">{t("about.mission.titleHighlight")}</span>
      </h2>

      <div className="grid gap-5 md:grid-cols-2 lg:gap-6">
        {CARDS.map(({ key, tile, character, place }) => (
          <article
            key={key}
            data-theme="light"
            className={`tm-card flex min-h-80 flex-col items-start gap-5 px-7 pt-8 pb-28 text-ink tm-scroll-in sm:px-9 sm:pt-9 ${tile}`}
          >
            <h3 className="tm-chip relative z-10 border-ink">{t(`about.mission.${key}.label`)}</h3>
            <p className="relative z-10 max-w-[30ch] font-display text-2xl leading-snug font-extrabold text-balance lg:text-[28px]">
              {t(`about.mission.${key}.text`)}
            </p>
            <PokeImage
              src={CHARACTERS[character]}
              className={`absolute h-auto w-32 tm-float-soft-a lg:w-40 ${place}`}
            />
          </article>
        ))}
      </div>

      <figure
        data-theme="light"
        className="tm-card mt-5 flex min-h-56 items-center bg-mustard px-7 py-10 text-ink tm-scroll-in sm:px-12 lg:mt-6 lg:min-h-64 lg:pr-[30%]"
      >
        <blockquote className="relative z-10 font-display text-[clamp(30px,3.6vw,52px)] leading-[1.02] font-black tracking-tight text-balance">
          {t("about.mission.quoteBefore")}
          <span className="text-hl-plum">{t("about.mission.quoteHighlight")}</span>
          {t("about.mission.quoteAfter")}
        </blockquote>
        <PokeImage
          src={CHARACTERS.fenn}
          className="absolute -right-4 -bottom-12 hidden h-auto w-48 -rotate-8 tm-float-soft-b sm:block lg:right-[6%] lg:w-60"
        />
      </figure>
    </section>
  );
}
