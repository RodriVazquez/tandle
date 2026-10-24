import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import Avatar from "../../components/Avatar.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import { useSyncPreferences } from "../../lib/theme.js";
import DeleteAccountDialog from "./DeleteAccountDialog.jsx";
import PreferencesSection from "./PreferencesSection.jsx";
import ProfileEditor from "./ProfileEditor.jsx";
import ProgressSection from "./ProgressSection.jsx";

export const route = { path: "/perfil", layout: "app", guard: "onboarded" };

function ProfileSummary({ user, catalog, onEdit }) {
  const { t, lang } = useI18n();
  const avatarLabel = catalog.avatars.find((a) => a.key === user.avatarPreset);
  const interests = catalog.interests.filter((i) => user.interestIds.includes(i.id));
  return (
    <section className="flex flex-col gap-4 rounded-card bg-surface p-4 shadow-card">
      <div className="flex items-center gap-4">
        <Avatar
          preset={user.avatarPreset}
          hasPhoto={user.hasPhoto}
          userId={user.id}
          label={lang === "en" ? avatarLabel?.labelEn : avatarLabel?.labelEs}
          size="lg"
        />
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-xl font-semibold">{user.displayName}</p>
          <p className="text-sm text-text-muted">{user.email}</p>
        </div>
      </div>
      {user.bio && <p>{user.bio}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {user.level && (
          <p>
            <span className="text-text-muted">{t("profile.level")} </span>
            <span className="font-semibold">{t(`level.${user.level}`)}</span>
          </p>
        )}
        <Link to="/nivel" className="inline-flex min-h-11 items-center text-primary underline">
          {t("profile.retakePlacement")}
        </Link>
      </div>
      <ul className="flex flex-wrap gap-2" aria-label={t("profile.interests")}>
        {interests.map((interest) => (
          <li
            key={interest.id}
            className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-sm"
          >
            <span aria-hidden="true">{interest.emoji}</span>
            {lang === "en" ? interest.nameEn : interest.nameEs}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onEdit}
        className="min-h-11 rounded-full border border-border px-6 font-semibold"
      >
        {t("profile.edit")}
      </button>
    </section>
  );
}

export default function ProfilePage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useMe();
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useSyncPreferences();

  const logout = useMutation({
    mutationFn: () => api.post("/api/auth/logout"),
    onSuccess: () => {
      queryClient.clear();
      navigate("/", { replace: true });
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t("nav.profile")}</h1>
      {catalog.isPending && (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="h-40 animate-pulse rounded-card bg-surface"
        />
      )}
      {catalog.isError && (
        <div className="flex flex-col gap-3">
          <p className="text-danger">{t("common.error")}</p>
          <button
            type="button"
            onClick={() => catalog.refetch()}
            className="min-h-11 rounded-full border border-border px-6 font-semibold"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {catalog.data && user && !editing && (
        <ProfileSummary user={user} catalog={catalog.data} onEdit={() => setEditing(true)} />
      )}
      {catalog.data && user && editing && (
        <ProfileEditor user={user} catalog={catalog.data} onDone={() => setEditing(false)} />
      )}
      {user && <ProgressSection />}
      {user && <PreferencesSection user={user} />}
      {user?.role === "admin" && (
        <Link
          to="/admin"
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-border px-6 font-semibold"
        >
          {t("admin.title")}
        </Link>
      )}
      {logout.error && (
        <p role="alert" className="text-danger">
          {t("common.error")}
        </p>
      )}
      <button
        type="button"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
        className="min-h-11 rounded-full border border-danger px-6 font-semibold text-danger"
      >
        {t("auth.logout")}
      </button>
      <button
        type="button"
        onClick={() => setDeleting(true)}
        className="min-h-11 rounded-full px-6 font-semibold text-danger underline"
      >
        {t("deleteAccount.open")}
      </button>
      {deleting && <DeleteAccountDialog onClose={() => setDeleting(false)} />}
    </div>
  );
}
