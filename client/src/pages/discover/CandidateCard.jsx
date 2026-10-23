import Avatar from "../../components/Avatar.jsx";
import { useI18n } from "../../i18n/index.jsx";

// Tarjeta del candidato actual. El feed sólo trae los intereses compartidos, que van resaltados.
export default function CandidateCard({ candidate, catalog }) {
  const { t, lang } = useI18n();
  const language = (code) => catalog.languages.find((l) => l.code === code);
  const native = language(candidate.nativeLanguage);
  const learning = language(candidate.learningLanguage);
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);
  const shared = catalog.interests.filter((i) => candidate.sharedInterestIds.includes(i.id));

  return (
    <article
      data-testid="candidate"
      className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-card"
    >
      <div className="flex items-center gap-4">
        <Avatar
          preset={candidate.avatarPreset}
          hasPhoto={candidate.hasPhoto}
          userId={candidate.id}
          label={candidate.displayName}
          size="lg"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="truncate text-xl font-semibold">
            {t("discover.nameAge", { name: candidate.displayName, age: candidate.age })}
          </h2>
          <p className="text-sm">
            <span aria-hidden="true">{native?.flag}</span> {nameOf(native)}
            <span aria-hidden="true"> → </span>
            <span className="sr-only"> {t("discover.learns")} </span>
            <span aria-hidden="true">{learning?.flag}</span> {nameOf(learning)}
          </p>
          {candidate.level && (
            <span className="w-fit rounded-full border border-primary px-2 text-sm text-primary">
              {t(`level.${candidate.level}`)}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-text-muted">{t("discover.shared")}</h3>
        <ul className="flex flex-wrap gap-2">
          {shared.map((interest) => (
            <li
              key={interest.id}
              className="inline-flex items-center gap-1 rounded-full bg-primary-strong px-3 py-1 text-sm text-on-primary"
            >
              <span aria-hidden="true">{interest.emoji}</span>
              {nameOf(interest)}
            </li>
          ))}
        </ul>
      </div>
      {candidate.bio && <p>{candidate.bio}</p>}
    </article>
  );
}
