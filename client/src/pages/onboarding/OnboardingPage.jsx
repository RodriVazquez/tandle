import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { avatarValid } from "../../components/AvatarPicker.jsx";
import { interestsValid } from "../../components/InterestPicker.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import AvatarStep from "./AvatarStep.jsx";
import BioStep from "./BioStep.jsx";
import InterestsStep from "./InterestsStep.jsx";
import LanguagesStep, { languagesValid } from "./LanguagesStep.jsx";

export const route = { path: "/bienvenida", layout: "bare", guard: "verified" };

const STEP_COUNT = 4;

const pill =
  "min-h-11 flex-1 rounded-full px-6 font-semibold transition-opacity duration-150 ease-out active:opacity-80 disabled:opacity-50";

function browserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

// El estado vive acá: volver un paso conserva lo elegido.
function Wizard({ catalog, user }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [languages, setLanguages] = useState({
    native: user.nativeLanguage ?? "",
    learning: user.learningLanguage ?? "",
  });
  const [interestIds, setInterestIds] = useState(user.interestIds ?? []);
  const [avatar, setAvatar] = useState({ preset: user.avatarPreset, photo: user.hasPhoto });
  const [bio, setBio] = useState(user.bio ?? "");

  const finish = useMutation({
    mutationFn: () =>
      api.patch("/api/me/profile", {
        nativeLanguage: languages.native,
        learningLanguage: languages.learning,
        interestIds,
        ...(avatar.photo ? {} : { avatarPreset: avatar.preset }),
        bio: bio.trim() === "" ? null : bio.trim(),
        timezone: browserTimezone(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      navigate("/nivel", { replace: true });
    },
  });

  const canContinue = [
    languagesValid(languages),
    interestsValid(interestIds),
    avatarValid(avatar),
    true,
  ][step];
  const isLast = step === STEP_COUNT - 1;

  function handleSubmit(event) {
    event.preventDefault();
    if (!canContinue) {
      return;
    }
    if (isLast) {
      finish.mutate();
    } else {
      setStep(step + 1);
    }
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
      <p className="text-sm font-semibold text-primary">
        {t("onboarding.progress", { step: step + 1, total: STEP_COUNT })}
      </p>
      {step === 0 && (
        <LanguagesStep languages={catalog.languages} value={languages} onChange={setLanguages} />
      )}
      {step === 1 && (
        <InterestsStep
          interests={catalog.interests}
          value={interestIds}
          onChange={setInterestIds}
        />
      )}
      {step === 2 && (
        <AvatarStep avatars={catalog.avatars} user={user} value={avatar} onChange={setAvatar} />
      )}
      {step === 3 && <BioStep value={bio} onChange={setBio} />}
      {finish.error && (
        <p role="alert" className="text-danger">
          {t("common.error")}
        </p>
      )}
      <div className="flex gap-3">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className={`${pill} border border-border text-text`}
          >
            {t("onboarding.back")}
          </button>
        )}
        <button
          type="submit"
          disabled={!canContinue || finish.isPending}
          className={`${pill} bg-primary-strong text-on-primary`}
        >
          {isLast ? t("onboarding.finish") : t("onboarding.next")}
        </button>
      </div>
    </form>
  );
}

export default function OnboardingPage() {
  const { t } = useI18n();
  const { data: user } = useMe();
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-6 px-4 py-8">
      {catalog.isPending && (
        <p role="status" className="text-text-muted">
          {t("common.loading")}
        </p>
      )}
      {catalog.isError && (
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold">{t("common.error")}</h1>
          <button
            type="button"
            onClick={() => catalog.refetch()}
            className="min-h-11 rounded-full border border-border px-6 font-semibold"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {catalog.data && user && <Wizard catalog={catalog.data} user={user} />}
    </main>
  );
}
