import { useMutation } from "@tanstack/react-query";
import { useI18n } from "../i18n/index.jsx";
import { api } from "../lib/api.js";
import Avatar from "./Avatar.jsx";
import { AVATAR_KEYS, avatarNameKey } from "./characters.js";

const UPLOAD_ERRORS = {
  PAYLOAD_TOO_LARGE: "onboarding.avatar.tooLarge",
  UNSUPPORTED_MEDIA: "onboarding.avatar.unsupported",
};

function uploadPhoto(file) {
  const form = new FormData();
  form.append("avatar", file);
  return api.post("/api/me/avatar", form);
}

export function avatarValid(value) {
  return Boolean(value.preset || value.photo);
}

// Avatar predefinido (radios nativos: el navegador maneja flechas y foco) o foto propia.
// `value` es { preset, photo }; la foto se sube al elegirla y `onUploaded` recibe el usuario.
export default function AvatarPicker({ avatars, userId, value, onChange, onUploaded, idPrefix }) {
  const { t } = useI18n();
  const upload = useMutation({
    mutationFn: uploadPhoto,
    onSuccess: (data) => {
      onChange({ preset: null, photo: true });
      onUploaded?.(data.user);
    },
  });

  function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      upload.mutate(file);
    }
  }

  const errorKey = upload.error ? (UPLOAD_ERRORS[upload.error.code] ?? "common.error") : null;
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
              const checked = !value.photo && value.preset === avatar.key;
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
                    onChange={() => onChange({ preset: avatar.key, photo: false })}
                    className="sr-only"
                  />
                  <Avatar preset={avatar.key} decorative size="md" />
                  <span>{label}</span>
                </label>
              );
            })}
        </div>
      </fieldset>
      <div className="flex items-center gap-3">
        {value.photo && <Avatar hasPhoto userId={userId} label={t("onboarding.avatar.photo")} />}
        <label
          htmlFor={fileId}
          className="tm-btn min-h-12 cursor-pointer border-2 border-outline px-5 text-base hover:bg-surface focus-within:outline-3 focus-within:outline-orange"
        >
          {upload.isPending ? t("common.loading") : t("onboarding.avatar.upload")}
          <input
            id={fileId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={handleFile}
          />
        </label>
      </div>
      {errorKey && (
        <p role="alert" className="font-semibold text-danger">
          {t(errorKey)}
        </p>
      )}
    </div>
  );
}
