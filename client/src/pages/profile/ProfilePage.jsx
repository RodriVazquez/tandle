import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import PageHeader from "../../components/PageHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import { useMediaQuery } from "../../lib/useMediaQuery.js";
import DeleteAccountDialog from "./DeleteAccountDialog.jsx";
import PreferencesSection from "./PreferencesSection.jsx";
import ProfileCard from "./ProfileCard.jsx";
import ProfileDesktop from "./ProfileDesktop.jsx";
import ProfileEditor from "./ProfileEditor.jsx";
import ProgressSection from "./ProgressSection.jsx";

export const route = { path: "/perfil", layout: "app", guard: "onboarded" };

export default function ProfilePage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useMe();
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Escritorio (lg): otra distribución en tres columnas; tablet y celular, la columna de siempre.
  const desktop = useMediaQuery("(min-width: 1024px)");

  const logout = useMutation({
    mutationFn: () => api.post("/api/auth/logout"),
    onSuccess: () => {
      queryClient.clear();
      navigate("/", { replace: true });
    },
  });

  if (desktop && catalog.data && user) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title={t("nav.profile")} streak />
        <ProfileDesktop
          user={user}
          catalog={catalog.data}
          editing={editing}
          onEdit={() => setEditing(true)}
          onEditDone={() => setEditing(false)}
          onLogout={() => logout.mutate()}
          loggingOut={logout.isPending}
          logoutError={logout.error}
          onDelete={() => setDeleting(true)}
        />
        {deleting && <DeleteAccountDialog onClose={() => setDeleting(false)} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5 md:mx-auto md:w-full md:max-w-[480px]">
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
        <ProfileCard user={user} catalog={catalog.data} onEdit={() => setEditing(true)} />
      )}
      {catalog.data && user && editing && (
        <ProfileEditor user={user} catalog={catalog.data} onDone={() => setEditing(false)} />
      )}
      {user && <ProgressSection />}
      {user && <PreferencesSection user={user} plain />}
      {user?.role === "admin" && (
        <Link
          to="/admin"
          className="tm-btn mt-3.5 border-2 border-outline bg-raised hover:bg-surface"
        >
          {t("admin.title")}
        </Link>
      )}
      {logout.error && (
        <p role="alert" className="font-semibold text-danger">
          {t("common.error")}
        </p>
      )}
      <div className="mt-3.5 grid grid-cols-2 gap-2.5 pb-5">
        <button
          type="button"
          disabled={logout.isPending}
          onClick={() => logout.mutate()}
          className="tm-btn border-2 border-outline px-3 text-base hover:bg-surface"
        >
          {t("auth.logout")}
        </button>
        <button
          type="button"
          onClick={() => setDeleting(true)}
          className="tm-btn border-2 border-terracotta bg-terracotta px-3 text-base text-white hover:border-red hover:bg-red"
        >
          {t("deleteAccount.open")}
        </button>
      </div>
      {deleting && <DeleteAccountDialog onClose={() => setDeleting(false)} />}
    </div>
  );
}
