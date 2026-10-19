import { useI18n } from "../../i18n/index.jsx";

export const MIN_INTERESTS = 3;
export const MAX_INTERESTS = 8;

// Paso 2: entre 3 y 8 intereses, como chips que se prenden y apagan.
export default function InterestsStep({ interests, value, onChange }) {
  const { t, lang } = useI18n();
  const count = value.length;
  const outOfRange = count < MIN_INTERESTS || count > MAX_INTERESTS;

  function toggle(id) {
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  }

  return (
    <>
      <h1 className="text-2xl font-bold">{t("onboarding.interests.title")}</h1>
      <p className="text-text-muted">{t("onboarding.interests.body")}</p>
      <ul className="flex flex-wrap gap-2">
        {interests.map((interest) => {
          const selected = value.includes(interest.id);
          return (
            <li key={interest.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => toggle(interest.id)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 transition-transform duration-150 ease-out active:scale-95 ${
                  selected
                    ? "border-primary-strong bg-primary-strong text-on-primary"
                    : "border-border bg-surface text-text"
                }`}
              >
                <span aria-hidden="true">{interest.emoji}</span>
                {lang === "en" ? interest.nameEn : interest.nameEs}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-text-muted" aria-live="polite">
        {t("onboarding.interests.count", { count, max: MAX_INTERESTS })}
      </p>
      {outOfRange && <p className="text-sm text-text">{t("onboarding.interests.range")}</p>}
    </>
  );
}

export function interestsValid(value) {
  return value.length >= MIN_INTERESTS && value.length <= MAX_INTERESTS;
}
