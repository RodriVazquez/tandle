import { Link } from "react-router";
import Avatar from "../../components/Avatar.jsx";
import { avatarNameKey } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

function Block({ title, children }) {
  return (
    <div className="flex flex-col gap-1.5 short:gap-1">
      <h3 className="text-xs font-extrabold tracking-wide text-text-muted uppercase">{title}</h3>
      {children}
    </div>
  );
}

// Tarjeta de la persona en escritorio: avatar, nombre, mail e idiomas arriba; sobre mí (completo);
// nivel e intereses; y los botones de test de nivel y editar, chicos y lado a lado. Si el
// contenido no entra, baja dentro de la tarjeta y los botones quedan siempre a la vista.
export default function ProfileCard({ user, catalog, onEdit }) {
  const { t, lang } = useI18n();
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);
  const language = (code) => catalog.languages.find((item) => item.code === code);
  const interests = catalog.interests.filter((i) => user.interestIds.includes(i.id));
  return (
    <section className="flex h-full animate-page-in flex-col gap-4 rounded-card border border-border bg-raised p-5 shadow-soft max-[1439px]:gap-3 short:gap-3 short:p-4 xl:p-6 xl:short:p-4">
      <div className="flex items-center gap-4">
        <Avatar
          preset={user.avatarPreset}
          hasPhoto={user.hasPhoto}
          userId={user.id}
          label={t(avatarNameKey(user.avatarPreset))}
          size="xlFit"
          frame="tile"
        />
        <div className="flex min-w-0 flex-col items-start gap-0.5">
          <p className="tm-section break-words">{user.displayName}</p>
          <p className="text-sm font-semibold break-all text-text-muted short:hidden">
            {user.email}
          </p>
          <dl className="m-0 mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-sm max-[1439px]:text-xs short:mt-1">
            <div className="flex gap-1">
              <dt className="text-text-muted">{t("profile.native")}:</dt>
              <dd className="m-0 font-bold">{nameOf(language(user.nativeLanguage))}</dd>
            </div>
            <div className="flex gap-1">
              <dt className="text-text-muted">{t("profile.learning")}:</dt>
              <dd className="m-0 font-bold">{nameOf(language(user.learningLanguage))}</dd>
            </div>
          </dl>
        </div>
      </div>
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto border-t border-border px-1 pt-3 short:gap-2 short:pt-2">
        <Block title={t("profile.about")}>
          <p
            className={`rounded-tile bg-surface px-3.5 py-2.5 text-ink short:py-2 dark:bg-cream ${
              user.bio ? "leading-snug max-[1439px]:text-sm" : "text-sm text-ink/70"
            }`}
          >
            {user.bio || t("profile.aboutEmpty")}
          </p>
        </Block>
        <Block title={t("profile.interests")}>
          <ul
            className="m-0 flex list-none flex-wrap gap-2 p-0"
            aria-label={t("profile.interests")}
          >
            {user.level && (
              <li className="rounded-chip bg-primary-strong px-3 py-1.5 text-sm leading-tight font-bold text-on-primary short:py-1">
                {t("profile.level")} {t(`level.${user.level}`)}
              </li>
            )}
            {interests.map((interest) => (
              <li key={interest.id} className="tm-tag short:py-1">
                {nameOf(interest)}
              </li>
            ))}
          </ul>
        </Block>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onEdit}
          className="tm-btn min-h-10 border-2 border-outline px-1.5 text-xs whitespace-nowrap hover:bg-surface min-[1400px]:text-sm"
        >
          {t("profile.edit")}
        </button>
        <Link
          to="/nivel"
          className="tm-btn min-h-10 border-2 border-primary-strong bg-primary-strong px-1.5 text-xs whitespace-nowrap text-on-primary min-[1400px]:text-sm"
        >
          {t("profile.retakePlacement")}
        </Link>
      </div>
    </section>
  );
}
