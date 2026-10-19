import { useI18n } from "../i18n/index.jsx";

export const MIN_INTERESTS = 3;
export const MAX_INTERESTS = 8;

export function interestsValid(value) {
  return value.length >= MIN_INTERESTS && value.length <= MAX_INTERESTS;
}

// Chips de intereses (3 a 8). Sin título: lo pone la pantalla que lo usa.
export default function InterestPicker({ interests, value, onChange }) {
  const { t, lang } = useI18n();
  const count = value.length;

  function toggle(id) {
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  }

  return (
    <div className="flex flex-col gap-3">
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
      {!interestsValid(value) && (
        <p className="text-sm text-text">{t("onboarding.interests.range")}</p>
      )}
    </div>
  );
}
