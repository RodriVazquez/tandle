import { useI18n } from "../../i18n/index.jsx";

const LEVEL_STEPS = { beginner: 1, intermediate: 2, advanced: 3 };

function LanguageCard({ label, name, detail, steps }) {
  return (
    <div className="flex flex-col items-start gap-1 rounded-tile bg-surface px-5 py-4 short:py-3 dark:bg-tile">
      <span className="rounded-chip bg-ink px-2.5 py-1 text-xs font-extrabold tracking-wide text-cream uppercase dark:bg-cream dark:text-ink">
        {label}
      </span>
      <p className="mt-1 font-display text-3xl leading-none short:text-2xl font-extrabold">
        {name}
      </p>
      <p className="text-sm font-semibold text-text-muted">{detail}</p>
      {steps != null && (
        <span aria-hidden="true" className="mt-1.5 flex gap-1.5">
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`h-1.5 w-10 rounded-full ${step <= steps ? "bg-orange" : "bg-border"}`}
            />
          ))}
        </span>
      )}
    </div>
  );
}

// Panel "Sobre …" de Descubrir en escritorio: su frase sobre fondo crema, los intereses en común y
// dos tarjetas, qué idioma enseña (nativo) y cuál aprende (con su nivel y una barrita de 3 pasos).
// El servidor sólo manda los intereses en común, por eso se muestran sólo esos.
export default function CandidateAbout({ candidate, catalog }) {
  const { t, lang } = useI18n();
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);
  const language = (code) => catalog.languages.find((item) => item.code === code);
  const shared = catalog.interests.filter((i) => candidate.sharedInterestIds.includes(i.id));
  return (
    <section className="flex flex-col gap-5 rounded-card bg-raised p-7 shadow-soft short:gap-2 short:p-4">
      <h2 className="font-display text-2xl font-extrabold short:text-xl">
        {t("discover.about", { name: candidate.displayName })}
      </h2>
      <div className="rounded-tile bg-surface px-5 py-4 text-ink short:py-2.5 dark:bg-cream">
        <p className="text-lg leading-snug short:line-clamp-2 short:text-base">
          {t("discover.quote", { text: candidate.bio || t("discover.decorativeBio") })}
        </p>
      </div>
      {shared.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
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
      <div className="grid grid-cols-2 gap-4">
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
