import { useI18n } from "../../i18n/index.jsx";

const select =
  "min-h-11 w-full rounded-input border border-border bg-surface px-3 text-text focus:border-primary";

// Paso 1: idioma nativo y el que quiere aprender (tienen que ser distintos).
export default function LanguagesStep({ languages, value, onChange }) {
  const { t, lang } = useI18n();
  const sameLanguage = value.native && value.native === value.learning;

  function field(id, key, labelKey) {
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="font-semibold">
          {t(labelKey)}
        </label>
        <select
          id={id}
          className={select}
          value={value[key]}
          onChange={(event) => onChange({ ...value, [key]: event.target.value })}
        >
          <option value="">{t("onboarding.languages.choose")}</option>
          {languages.map((language) => (
            <option key={language.code} value={language.code}>
              {language.flag} {lang === "en" ? language.nameEn : language.nameEs}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-bold">{t("onboarding.languages.title")}</h1>
      <p className="text-text-muted">{t("onboarding.languages.body")}</p>
      {field("onboarding-native", "native", "onboarding.languages.native")}
      {field("onboarding-learning", "learning", "onboarding.languages.learning")}
      {sameLanguage && (
        <p role="alert" className="text-danger">
          {t("onboarding.languages.different")}
        </p>
      )}
    </>
  );
}

export function languagesValid(value) {
  return Boolean(value.native && value.learning && value.native !== value.learning);
}
