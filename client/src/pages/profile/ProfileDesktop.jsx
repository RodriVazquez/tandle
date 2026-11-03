import { Link } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import PreferencesSection from "./PreferencesSection.jsx";
import ProfileCard from "./ProfileCard.jsx";
import ProfileEditDialog from "./ProfileEditDialog.jsx";
import {
  AchievementList,
  achievementCounts,
  StreakStats,
  useProgress,
} from "./ProgressSection.jsx";

// Perfil en escritorio (desde lg), en tres columnas: la persona con su racha debajo, los logros en
// una grilla de 2 y las preferencias con cerrar sesión y eliminar cuenta al pie. Mismos textos y
// datos que en celular; sólo cambia la distribución y las tarjetas van con el fondo de la página.
// Todo entra en la ventana: los logros reparten el alto en 4 filas. Editar perfil se abre en una
// ventana centrada (ProfileEditDialog).
export default function ProfileDesktop({
  user,
  catalog,
  editing,
  onEdit,
  onEditDone,
  onLogout,
  loggingOut,
  logoutError,
  onDelete,
}) {
  const { t } = useI18n();
  const progress = useProgress();
  const { unlocked, total } = achievementCounts(progress);
  return (
    <div className="-mb-6 grid h-[calc(100dvh-13rem)] min-h-96 grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1.05fr)] gap-8">
      <div className="flex min-h-0 flex-col gap-6 short:gap-4">
        <div className="min-h-0 flex-1">
          <ProfileCard user={user} catalog={catalog} onEdit={onEdit} fit />
        </div>
        <StreakStats progress={progress} plain />
      </div>
      <section className="flex min-h-0 flex-col gap-5">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 className="tm-section">{t("progress.achievements")}</h2>
          {progress.data && (
            <p className="text-sm font-bold text-text-muted">
              {t("progress.achievementsOf", { count: unlocked, total })}
            </p>
          )}
        </div>
        {progress.isPending && (
          <div
            role="status"
            aria-label={t("common.loading")}
            className="h-96 animate-pulse rounded-card bg-surface"
          />
        )}
        <div className="min-h-0 flex-1">
          <AchievementList progress={progress} plain />
        </div>
      </section>
      {editing && <ProfileEditDialog user={user} catalog={catalog} onClose={onEditDone} />}
      <PreferencesSection user={user} plain>
        <div className="mt-auto flex flex-col gap-3 pt-6 short:gap-2 short:pt-3">
          {user.role === "admin" && (
            <Link to="/admin" className="tm-btn border-2 border-outline bg-raised hover:bg-surface">
              {t("admin.title")}
            </Link>
          )}
          {logoutError && (
            <p role="alert" className="font-semibold text-danger">
              {t("common.error")}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 xl:gap-3">
            <button
              type="button"
              disabled={loggingOut}
              onClick={onLogout}
              className="tm-btn min-h-11 border-2 border-outline px-2 text-sm whitespace-nowrap hover:bg-surface xl:text-base"
            >
              {t("auth.logout")}
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="tm-btn min-h-11 border-2 border-terracotta bg-terracotta px-2 text-sm whitespace-nowrap text-white hover:border-red hover:bg-red xl:text-base"
            >
              {t("deleteAccount.open")}
            </button>
          </div>
        </div>
      </PreferencesSection>
    </div>
  );
}
