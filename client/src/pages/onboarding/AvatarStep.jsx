import AvatarPicker from "../../components/AvatarPicker.jsx";
import { useI18n } from "../../i18n/index.jsx";

// Paso 3: un avatar predefinido o una foto propia.
export default function AvatarStep({ avatars, user, value, onChange }) {
  const { t } = useI18n();
  return (
    <>
      <h1 className="text-2xl font-bold">{t("onboarding.avatar.title")}</h1>
      <AvatarPicker
        avatars={avatars}
        userId={user.id}
        value={value}
        onChange={onChange}
        idPrefix="onboarding"
      />
    </>
  );
}
