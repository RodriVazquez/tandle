import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import AvatarPicker, { avatarValid } from "../../components/AvatarPicker.jsx";
import InterestPicker, { interestsValid } from "../../components/InterestPicker.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import IntroAudioSection from "./IntroAudioSection.jsx";

const MAX_BIO = 160;
const input = "tm-field w-full border-outline";

// Edición de nombre, bio, intereses, avatar y audio de presentación. `wide` (ventana de
// escritorio): tres columnas (nombre y sobre mí, intereses, avatar) con el título y los botones
// fijos; "Sobre mí" se estira hasta la altura del último interés. Sigue el tema claro u oscuro de
// la app (fondo `bg-raised`).
export default function ProfileEditor({ user, catalog, onDone, wide = false }) {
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
        avatarPreset: avatar.preset,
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

  const nameField = (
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
  );
  const bioField = (
    <div className={`flex flex-col gap-2.5 ${wide ? "flex-1" : ""}`}>
      <label htmlFor="profile-bio" className="font-semibold">
        {t("onboarding.bio.label")}
      </label>
      {/* El alto del texto es siempre un número entero de líneas: nunca queda una cortada a la mitad;
          lo que no entra aparece al bajar. */}
      <div className={`tm-area-box border-outline ${wide ? "min-h-28 flex-1" : ""}`}>
        <textarea
          id="profile-bio"
          rows={wide ? 4 : 3}
          maxLength={MAX_BIO}
          aria-describedby="profile-bio-count"
          className={`tm-area-field ${wide ? "h-[round(down,100%,1lh)] min-h-[3lh]" : "h-[3lh]"}`}
          value={bio}
          onChange={(event) => setBio(event.target.value)}
        />
      </div>
      <p id="profile-bio-count" className="text-right text-sm text-text-muted">
        {t("onboarding.bio.count", { count: bio.length, max: MAX_BIO })}
      </p>
    </div>
  );
  const interestsField = (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">{t("profile.interests")}</h3>
      <InterestPicker interests={catalog.interests} value={interestIds} onChange={setInterestIds} />
    </div>
  );
  const avatarField = (
    <AvatarPicker
      avatars={catalog.avatars}
      userId={user.id}
      value={avatar}
      onChange={setAvatar}
      idPrefix="profile"
    />
  );
  const footer = (
    <>
      {save.error && (
        <p role="alert" className="text-danger">
          {t("common.error")}
        </p>
      )}
      {/* Lado a lado; si no entran sin cortar el texto (celular angosto), uno debajo del otro. */}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={!valid || save.isPending}
          className="tm-btn flex-1 bg-primary-strong px-3 whitespace-nowrap text-on-primary"
        >
          {t("profile.save")}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="tm-btn flex-1 border-2 border-outline px-3 whitespace-nowrap"
        >
          {t("profile.cancel")}
        </button>
      </div>
    </>
  );

  if (wide) {
    return (
      <form
        className="relative flex max-h-[calc(100dvh-3rem)] animate-page-in flex-col overflow-hidden rounded-card border border-border bg-raised text-text short:max-h-[calc(100dvh-1.5rem)]"
        onSubmit={handleSubmit}
        noValidate
      >
        <h2 className="px-7 pt-6 pb-4 font-display text-2xl font-extrabold tracking-tight short:pt-4 short:pb-2.5 short:text-xl">
          {t("profile.edit")}
        </h2>
        <div className="grid min-h-0 flex-1 grid-cols-3 items-stretch gap-x-8 overflow-y-auto px-7 pb-5 short:pb-3">
          <div className="flex flex-col gap-5">
            {nameField}
            {bioField}
          </div>
          <div>{interestsField}</div>
          <div>
            {avatarField}
            <IntroAudioSection user={user} inline />
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t border-border px-7 pt-4 pb-6 short:pt-3 short:pb-4">
          {footer}
        </div>
      </form>
    );
  }

  return (
    <form
      className="flex animate-page-in flex-col gap-4 rounded-card border border-border bg-raised p-5 text-text"
      onSubmit={handleSubmit}
      noValidate
    >
      <h2 className="font-display text-2xl font-extrabold tracking-tight">{t("profile.edit")}</h2>
      {nameField}
      {bioField}
      {interestsField}
      {avatarField}
      <IntroAudioSection user={user} inline />
      {footer}
    </form>
  );
}
