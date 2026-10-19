import { useMutation } from "@tanstack/react-query";
import { useI18n } from "../i18n/index.jsx";
import { api } from "../lib/api.js";
import Avatar from "./Avatar.jsx";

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
  const { t, lang } = useI18n();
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
        <legend className="mb-2 font-semibold">{t("onboarding.avatar.group")}</legend>
        <div className="grid grid-cols-4 gap-2">
          {avatars.map((avatar) => {
            const label = lang === "en" ? avatar.labelEn : avatar.labelEs;
            const checked = !value.photo && value.preset === avatar.key;
            return (
              <label
                key={avatar.key}
                className={`flex min-h-11 cursor-pointer flex-col items-center gap-1 rounded-card border-2 p-2 text-sm transition-transform duration-150 ease-out focus-within:outline-3 focus-within:outline-primary active:scale-95 ${
                  checked ? "border-primary bg-surface" : "border-transparent"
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
          className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-border px-6 font-semibold focus-within:outline-3 focus-within:outline-primary"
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
        <p role="alert" className="text-danger">
          {t(errorKey)}
        </p>
      )}
    </div>
  );
}
