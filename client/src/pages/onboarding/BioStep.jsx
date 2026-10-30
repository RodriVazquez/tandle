import { useI18n } from "../../i18n/index.jsx";

export const MAX_BIO = 160;

// Paso 4: bio opcional con contador.
export default function BioStep({ value, onChange }) {
  const { t } = useI18n();
  return (
    <>
      <h1 className="tm-title">{t("onboarding.bio.title")}</h1>
      <div className="flex flex-col gap-2.5">
        <label htmlFor="onboarding-bio" className="font-semibold">
          {t("onboarding.bio.label")}
        </label>
        <textarea
          id="onboarding-bio"
          rows={4}
          maxLength={MAX_BIO}
          aria-describedby="onboarding-bio-count"
          className="tm-area w-full border-outline"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <p id="onboarding-bio-count" className="text-right text-sm text-text-muted">
          {t("onboarding.bio.count", { count: value.length, max: MAX_BIO })}
        </p>
      </div>
    </>
  );
}
