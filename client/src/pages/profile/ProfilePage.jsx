import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import Avatar from "../../components/Avatar.jsx";
import { avatarNameKey } from "../../components/characters.js";
import PageHeader from "../../components/PageHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import DeleteAccountDialog from "./DeleteAccountDialog.jsx";
import IntroAudioSection from "./IntroAudioSection.jsx";
import PreferencesSection from "./PreferencesSection.jsx";
import ProfileEditor from "./ProfileEditor.jsx";
import ProgressSection from "./ProgressSection.jsx";

export const route = { path: "/perfil", layout: "app", guard: "onboarded" };

function ProfileSummary({ user, catalog, onEdit }) {
  const { t, lang } = useI18n();
  const interests = catalog.interests.filter((i) => user.interestIds.includes(i.id));
  return (
    <section data-theme="light" className="tm-card flex animate-page-in flex-col gap-4 bg-sage p-5">
      <div className="flex items-center gap-4">
        <Avatar
          preset={user.avatarPreset}
          hasPhoto={user.hasPhoto}
          userId={user.id}
          label={t(avatarNameKey(user.avatarPreset))}
          size="xl"
          frame="raised"
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="font-display text-name font-extrabold break-words">{user.displayName}</p>
          <p className="text-sm font-semibold break-all text-text-muted">{user.email}</p>
        </div>
      </div>
      <ul className="flex flex-wrap items-center gap-2" aria-label={t("profile.interests")}>
        {user.level && (
          <li className="rounded-chip bg-orange px-3.25 py-1.75 text-sm leading-tight font-bold text-ink">
            {t("profile.level")} {t(`level.${user.level}`)}
          </li>
        )}
        {interests.map((interest) => (
          <li key={interest.id} className="tm-tag bg-cream/40">
            {lang === "en" ? interest.nameEn : interest.nameEs}
          </li>
        ))}
      </ul>
      {user.bio && <p className="text-text-muted">{user.bio}</p>}
      <div className="flex flex-col gap-2.5">
        <Link to="/nivel" className="tm-btn min-h-13.5 bg-ink text-cream">
          {t("profile.retakePlacement")}
        </Link>
        <button
          type="button"
          onClick={onEdit}
          className="tm-btn min-h-13.5 border-2 border-ink hover:bg-cream/40"
        >
          {t("profile.edit")}
        </button>
      </div>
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

  const logout = useMutation({
    mutationFn: () => api.post("/api/auth/logout"),
    onSuccess: () => {
      queryClient.clear();
      navigate("/", { replace: true });
    },
  });

  return (
    <div className="flex flex-col gap-3.5">
      <PageHeader title={t("nav.profile")} streak />
      {catalog.isPending && (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="h-60 animate-pulse rounded-card bg-surface"
        />
      )}
      {catalog.isError && (
        <div className="flex flex-col gap-3 rounded-tile bg-surface p-5">
          <p className="font-semibold text-danger">{t("common.error")}</p>
          <button
            type="button"
            onClick={() => catalog.refetch()}
            className="tm-btn border-2 border-outline"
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
      {user && <IntroAudioSection user={user} />}
      {user && <ProgressSection />}
      {user && <PreferencesSection user={user} />}
      {user?.role === "admin" && (
        <Link to="/admin" className="tm-btn mt-3.5 border-2 border-outline hover:bg-surface">
          {t("admin.title")}
        </Link>
      )}
      {logout.error && (
        <p role="alert" className="font-semibold text-danger">
          {t("common.error")}
        </p>
      )}
      <div className="mt-3.5 flex flex-col gap-2.5 pb-5">
        <button
          type="button"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
          className="tm-btn border-2 border-outline hover:bg-surface"
        >
          {t("auth.logout")}
        </button>
        <button
          type="button"
          onClick={() => setDeleting(true)}
          className="tm-btn border-2 border-terracotta text-terracotta hover:bg-terracotta hover:text-cream"
        >
          {t("deleteAccount.open")}
        </button>
      </div>
      {deleting && <DeleteAccountDialog onClose={() => setDeleting(false)} />}
    </div>
  );
}
