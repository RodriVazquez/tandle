import IntroAudioPlayer from "../../components/IntroAudioPlayer.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { useMediaQuery } from "../../lib/useMediaQuery.js";
import { useFitText } from "./useFitText.js";

export const LEVEL_STEPS = { beginner: 1, intermediate: 2, advanced: 3 };

// Tarjeta de un idioma (Enseña / Aprende) con su nivel y la barrita de 3 pasos. `className`: fondo y
// relleno según dónde va (por defecto, crema sobre una tarjeta blanca).
export function LanguageCard({
  label,
  name,
  detail,
  steps,
  className = "bg-surface px-5 py-4 short:py-3 dark:bg-tile",
}) {
  return (
    <div className={`flex flex-col items-start gap-1 rounded-tile ${className}`}>
      <span className="rounded-chip bg-ink px-2.5 py-1 text-xs font-extrabold tracking-wide text-cream uppercase dark:bg-cream dark:text-ink">
        {label}
      </span>
      {/* El idioma y, a la derecha, su nivel (Nativo, Avanzado…). */}
      <div className="mt-1 flex w-full flex-wrap items-baseline justify-between gap-x-3">
        <p className="font-display text-3xl leading-none font-extrabold short:text-2xl">{name}</p>
        <p className="text-sm font-semibold text-text-muted">{detail}</p>
      </div>
      {steps != null && (
        <span aria-hidden="true" className="mt-1.5 flex w-full max-w-34 gap-1.5">
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`h-1.5 flex-1 rounded-full ${step <= steps ? "bg-orange" : "bg-border"}`}
            />
          ))}
        </span>
      )}
    </div>
  );
}

// Panel "Sobre …" de Descubrir: los intereses en común arriba, su frase (o un aviso si no escribió
// nada) sobre fondo crema y dos tarjetas, qué idioma enseña (nativo) y cuál aprende (con su nivel
// y una barrita de 3 pasos).
// El servidor sólo manda los intereses en común, por eso se muestran sólo esos.
// `compact` (celular): menos relleno. Si no (tablet y escritorio), ocupa todo el alto de su lugar y
// la frase crece para llenar el espacio, grande y en negrita: toma el tamaño más grande con el que
// entra entera (una corta se ve bien grande, una larga se achica lo justo). Si con el mínimo no
// entra, la caja se desplaza (sin barrita) en vez de cortarla.
export default function CandidateAbout({ candidate, catalog, compact = false }) {
  const { t, lang } = useI18n();
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);
  const language = (code) => catalog.languages.find((item) => item.code === code);
  const shared = catalog.interests.filter((i) => candidate.sharedInterestIds.includes(i.id));
  // Sin "Sobre mí" se dice eso, sin comillas: nunca se le atribuye un texto que no escribió.
  const bio = candidate.bio
    ? t("discover.quote", { text: candidate.bio })
    : t("discover.noBio", { name: candidate.displayName });
  // Escritorio: la frase toma el tamaño más grande con el que entra entera en su caja (en tablet
  // vertical la caja crece con el texto).
  const fitted = useMediaQuery("(min-width: 1024px)") && !compact;
  const bioFit = useFitText({ min: 15, max: 24, enabled: fitted, deps: [bio] });
  return (
    <section
      className={`flex flex-col rounded-card bg-raised shadow-soft ${
        compact ? "gap-4 p-5" : "gap-5 p-6 lg:h-full lg:p-7 short:gap-2 short:p-4"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-extrabold short:text-xl">
          {t("discover.about", { name: candidate.displayName })}
        </h2>
        {candidate.introAudioMs && (
          <IntroAudioPlayer
            userId={candidate.id}
            durationMs={candidate.introAudioMs}
            name={candidate.displayName}
          />
        )}
      </div>
      {shared.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h3 className="text-sm font-bold text-text-muted">{t("discover.filterInterests")}</h3>
            <span className="flex items-center gap-1.5 text-xs font-bold text-text-muted">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-primary-strong" />
              {t("discover.sharedLegend")}
            </span>
          </div>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {shared.map((interest) => (
              <li
                key={interest.id}
                className="rounded-full border-2 border-primary-strong bg-primary-strong px-3.5 py-1 text-sm font-bold text-on-primary"
              >
                {nameOf(interest)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div
        ref={bioFit.box}
        className={`rounded-tile bg-surface text-ink dark:bg-tile dark:text-text ${
          compact
            ? "px-5 py-4"
            : "flex flex-col px-6 py-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:px-7 lg:py-6 lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden short:px-5 short:py-2.5"
        }`}
      >
        <p
          ref={bioFit.text}
          className={compact ? "text-lg leading-snug" : "my-auto text-lg leading-snug font-bold"}
        >
          {bio}
        </p>
      </div>
      <div className={`grid grid-cols-2 ${compact ? "gap-3" : "gap-4"}`}>
        <LanguageCard
          label={t("discover.teaches")}
          name={nameOf(language(candidate.nativeLanguage))}
          detail={t("discover.nativeLevel")}
        />
        <LanguageCard
          label={t("discover.learningLabel")}
          name={nameOf(language(candidate.learningLanguage))}
          detail={candidate.level ? t(`level.${candidate.level}`) : ""}
          steps={candidate.level ? LEVEL_STEPS[candidate.level] : null}
        />
      </div>
    </section>
  );
}
