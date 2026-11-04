import { useI18n } from "../i18n/index.jsx";
import Avatar from "./Avatar.jsx";
import { AVATAR_KEYS, avatarNameKey } from "./characters.js";
import { usePhoto } from "./usePhoto.js";

export function avatarValid(value) {
  return Boolean(value.preset || value.photo);
}

// Personaje (radios nativos: el navegador maneja flechas y foco) y, aparte, la foto propia. La foto
// se ve en lugar del personaje mientras exista; el personaje elegido se guarda igual y vuelve a verse
// al quitar la foto. `value` es { preset, photo }; subir o quitar la foto pasa en el momento y
// `onUploaded` recibe el usuario actualizado.
export default function AvatarPicker({ avatars, userId, value, onChange, onUploaded, idPrefix }) {
  const { t } = useI18n();
  const photo = usePhoto((user) => {
    onChange({ preset: value.preset, photo: user.hasPhoto });
    onUploaded?.(user);
  });

  function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      photo.upload(file);
    }
  }

  const fileId = `${idPrefix}-photo`;

  return (
    <div className="flex flex-col gap-3">
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 text-sm font-bold text-text-muted">
          {t("onboarding.avatar.group")}
        </legend>
        <div className="grid grid-cols-4 gap-2">
          {avatars
            .filter((avatar) => AVATAR_KEYS.includes(avatar.key))
            .map((avatar) => {
              const label = t(avatarNameKey(avatar.key));
              const checked = value.preset === avatar.key;
              return (
                <label
                  key={avatar.key}
                  className={`flex min-h-11 cursor-pointer flex-col items-center gap-1 rounded-tile border-2 p-2 text-sm font-bold transition-all duration-200 ease-out focus-within:outline-3 focus-within:outline-orange hover:-translate-y-0.5 active:scale-95 ${
                    checked ? "border-outline bg-surface" : "border-transparent hover:bg-surface"
                  }`}
                >
                  <input
                    type="radio"
                    name={`${idPrefix}-avatar`}
                    value={avatar.key}
                    checked={checked}
                    onChange={() => onChange({ preset: avatar.key, photo: value.photo })}
                    className="sr-only"
                  />
                  <Avatar preset={avatar.key} decorative size="md" />
                  <span>{label}</span>
                </label>
              );
            })}
        </div>
      </fieldset>
      {value.photo && <p className="text-sm text-text-muted">{t("onboarding.avatar.photoHint")}</p>}
      <div className="flex flex-wrap items-center gap-3">
        {value.photo && <Avatar hasPhoto userId={userId} label={t("onboarding.avatar.photo")} />}
        <label
          htmlFor={fileId}
          className="tm-btn min-h-12 cursor-pointer border-2 border-outline px-5 text-base hover:bg-surface focus-within:outline-3 focus-within:outline-orange"
        >
          {photo.uploading
            ? t("common.loading")
            : t(value.photo ? "onboarding.avatar.change" : "onboarding.avatar.upload")}
          <input
            id={fileId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={photo.pending}
            onChange={handleFile}
          />
        </label>
        {value.photo && (
          <button
            type="button"
            disabled={photo.pending}
            onClick={photo.remove}
            className="tm-btn min-h-12 border-2 border-danger px-5 text-base text-danger hover:bg-surface"
          >
            {t("onboarding.avatar.remove")}
          </button>
        )}
      </div>
      {photo.errorKey && (
        <p role="alert" className="font-semibold text-danger">
          {t(photo.errorKey)}
        </p>
      )}
    </div>
  );
}
