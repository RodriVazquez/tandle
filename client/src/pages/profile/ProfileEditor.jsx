import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import AvatarPicker, { avatarValid } from "../../components/AvatarPicker.jsx";
import InterestPicker, { interestsValid } from "../../components/InterestPicker.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

const MAX_BIO = 160;
const input =
  "min-h-11 w-full rounded-input border border-border bg-surface px-3 text-text focus:border-primary";

// Edición de nombre, bio, intereses y avatar.
export default function ProfileEditor({ user, catalog, onDone }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [bio, setBio] = useState(user.bio ?? "");
  const [interestIds, setInterestIds] = useState(user.interestIds);
  const [avatar, setAvatar] = useState({ preset: user.avatarPreset, photo: user.hasPhoto });

  const save = useMutation({
    mutationFn: () =>
      api.patch("/api/me/profile", {
        displayName: displayName.trim(),
        bio: bio.trim() === "" ? null : bio.trim(),
        interestIds,
        ...(avatar.photo ? {} : { avatarPreset: avatar.preset }),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(["me"], data.user);
      onDone();
    },
  });

  const valid = displayName.trim().length > 0 && interestsValid(interestIds) && avatarValid(avatar);

  function handleSubmit(event) {
    event.preventDefault();
    if (valid) {
      save.mutate();
    }
  }

  return (
    <form
      className="flex flex-col gap-4 rounded-card bg-surface p-4 shadow-card"
      onSubmit={handleSubmit}
      noValidate
    >
      <h2 className="text-xl font-semibold">{t("profile.edit")}</h2>
      <div className="flex flex-col gap-1">
        <label htmlFor="profile-name" className="font-semibold">
          {t("auth.register.displayName")}
        </label>
        <input
          id="profile-name"
          className={input}
          maxLength={40}
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="profile-bio" className="font-semibold">
          {t("onboarding.bio.label")}
        </label>
        <textarea
          id="profile-bio"
          rows={3}
          maxLength={MAX_BIO}
          aria-describedby="profile-bio-count"
          className="w-full rounded-input border border-border bg-surface p-3 text-text focus:border-primary"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
        />
        <p id="profile-bio-count" className="text-right text-sm text-text-muted">
          {t("onboarding.bio.count", { count: bio.length, max: MAX_BIO })}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-semibold">{t("profile.interests")}</h3>
        <InterestPicker
          interests={catalog.interests}
          value={interestIds}
          onChange={setInterestIds}
        />
      </div>
      <AvatarPicker
        avatars={catalog.avatars}
        userId={user.id}
        value={avatar}
        onChange={setAvatar}
        onUploaded={(updated) => queryClient.setQueryData(["me"], updated)}
        idPrefix="profile"
      />
      {save.error && (
        <p role="alert" className="text-danger">
          {t("common.error")}
        </p>
      )}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onDone}
          className="min-h-11 flex-1 rounded-full border border-border px-6 font-semibold"
        >
          {t("profile.cancel")}
        </button>
        <button
          type="submit"
          disabled={!valid || save.isPending}
          className="min-h-11 flex-1 rounded-full bg-primary-strong px-6 font-semibold text-on-primary transition-opacity duration-150 ease-out active:opacity-80 disabled:opacity-50"
        >
          {t("profile.save")}
        </button>
      </div>
    </form>
  );
}
