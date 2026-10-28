import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import AvatarPicker, { avatarValid } from "../../components/AvatarPicker.jsx";
import InterestPicker, { interestsValid } from "../../components/InterestPicker.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

const MAX_BIO = 160;
const input = "tm-field w-full border-outline";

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
      data-theme="light"
      className="tm-card flex animate-page-in flex-col gap-4 bg-sage p-5"
      onSubmit={handleSubmit}
      noValidate
    >
      <h2 className="font-display text-2xl font-extrabold tracking-tight">{t("profile.edit")}</h2>
      <div className="flex flex-col gap-2.5">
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
      <div className="flex flex-col gap-2.5">
        <label htmlFor="profile-bio" className="font-semibold">
          {t("onboarding.bio.label")}
        </label>
        <textarea
          id="profile-bio"
          rows={3}
          maxLength={MAX_BIO}
          aria-describedby="profile-bio-count"
          className="tm-area w-full border-outline"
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
        <button type="button" onClick={onDone} className="tm-btn flex-1 border-2 border-outline">
          {t("profile.cancel")}
        </button>
        <button
          type="submit"
          disabled={!valid || save.isPending}
          className="tm-btn flex-1 bg-primary-strong text-on-primary"
        >
          {t("profile.save")}
        </button>
      </div>
    </form>
  );
}
