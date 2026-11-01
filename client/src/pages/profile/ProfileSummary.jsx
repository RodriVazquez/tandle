import { Link } from "react-router";
import Avatar from "../../components/Avatar.jsx";
import { avatarNameKey } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

// Tarjeta de la persona: avatar, nombre, mail, nivel, intereses, bio y los botones de test de nivel
// y editar. `plain`: con el fondo de la página y los botones lado a lado (escritorio).
export default function ProfileSummary({ user, catalog, onEdit, plain = false }) {
  const { t, lang } = useI18n();
  const interests = catalog.interests.filter((i) => user.interestIds.includes(i.id));
  return (
    <section
      data-theme={plain ? undefined : "light"}
      className={
        plain
          ? "flex h-full animate-page-in flex-col gap-4 rounded-card border border-border bg-raised p-5 shadow-soft xl:gap-5 xl:p-6"
          : "tm-card flex animate-page-in flex-col gap-4 bg-sage p-5"
      }
    >
      <div className="flex items-center gap-4">
        <Avatar
          preset={user.avatarPreset}
          hasPhoto={user.hasPhoto}
          userId={user.id}
          label={t(avatarNameKey(user.avatarPreset))}
          size={plain ? "xlFit" : "xl"}
          frame={plain ? "tile" : "raised"}
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="font-display text-name font-extrabold break-words">{user.displayName}</p>
          <p className="text-sm font-semibold break-all text-text-muted">{user.email}</p>
        </div>
      </div>
      <ul className="flex flex-wrap items-center gap-2" aria-label={t("profile.interests")}>
        {user.level && (
          <li
            className={`rounded-chip px-3.25 py-1.75 text-sm leading-tight font-bold ${plain ? "bg-primary-strong text-on-primary" : "bg-orange text-ink"}`}
          >
            {t("profile.level")} {t(`level.${user.level}`)}
          </li>
        )}
        {interests.map((interest) => (
          <li key={interest.id} className={`tm-tag ${plain ? "" : "bg-cream/40"}`}>
            {lang === "en" ? interest.nameEn : interest.nameEs}
          </li>
        ))}
      </ul>
      {user.bio && (
        <p className={`text-text-muted ${plain ? "line-clamp-3 short:hidden" : ""}`}>{user.bio}</p>
      )}
      <div
        className={
          plain
            ? "mt-auto flex flex-wrap gap-3 [&>*]:flex-1 [&>*]:whitespace-nowrap"
            : "flex flex-col gap-2.5"
        }
      >
        <Link
          to="/nivel"
          className={
            plain
              ? "tm-btn min-h-13 border-2 border-outline px-5 hover:bg-surface"
              : "tm-btn min-h-13.5 bg-ink text-cream"
          }
        >
          {t("profile.retakePlacement")}
        </Link>
        <button
          type="button"
          onClick={onEdit}
          className={
            plain
              ? "tm-btn min-h-13 border-2 border-outline px-5 hover:bg-surface"
              : "tm-btn min-h-13.5 border-2 border-ink hover:bg-cream/40"
          }
        >
          {t("profile.edit")}
        </button>
      </div>
    </section>
  );
}
