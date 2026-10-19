import InterestPicker from "../../components/InterestPicker.jsx";
import { useI18n } from "../../i18n/index.jsx";

// Paso 2: entre 3 y 8 intereses.
export default function InterestsStep({ interests, value, onChange }) {
  const { t } = useI18n();
  return (
    <>
      <h1 className="text-2xl font-bold">{t("onboarding.interests.title")}</h1>
      <p className="text-text-muted">{t("onboarding.interests.body")}</p>
      <InterestPicker interests={interests} value={value} onChange={onChange} />
    </>
  );
}
