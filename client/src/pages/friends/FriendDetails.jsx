import { useI18n } from "../../i18n/index.jsx";
import { LanguageCard, LEVEL_STEPS } from "../discover/CandidateAbout.jsx";
import { interestsOf } from "../discover/demoCities.js";

// Piezas de la ficha de un amigo que comparten celular y escritorio.

// Intereses del amigo; los que tiene en común contigo van rellenos (con la leyenda arriba).
export function FriendInterests({ friend, catalog, myInterestIds = [] }) {
  const { t, lang } = useI18n();
  const interests = interestsOf(friend, catalog);
  if (interests.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <h2 className="text-sm font-bold text-text-muted">{t("discover.filterInterests")}</h2>
        <span className="flex items-center gap-1.5 text-xs font-bold text-text-muted">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-primary-strong" />
          {t("discover.sharedLegend")}
        </span>
      </div>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {interests.map((interest) => {
          const shared = myInterestIds.includes(interest.id);
          return (
            <li
              key={interest.id}
              className={`rounded-full border-2 px-3.5 py-1 text-sm font-bold ${
                shared
                  ? "border-primary-strong bg-primary-strong text-on-primary"
                  : "border-outline"
              }`}
            >
              {lang === "en" ? interest.nameEn : interest.nameEs}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Enseña (su idioma nativo) y Aprende (con su nivel y la barrita de 3 pasos), lado a lado.
// `className`: fondo y relleno de cada tarjeta según dónde va.
export function FriendLanguages({ friend, catalog, className }) {
  const { t, lang } = useI18n();
  const nameOf = (code) => {
    const item = catalog.languages.find((language) => language.code === code);
    return (lang === "en" ? item?.nameEn : item?.nameEs) ?? code;
  };
  return (
    <div className="grid grid-cols-2 gap-3">
      <LanguageCard
        label={t("discover.teaches")}
        name={nameOf(friend.nativeLanguage)}
        detail={t("discover.nativeLevel")}
        steps={3}
        className={className}
      />
      <LanguageCard
        label={t("discover.learningLabel")}
        name={nameOf(friend.learningLanguage)}
        detail={friend.level ? t(`level.${friend.level}`) : ""}
        steps={friend.level ? LEVEL_STEPS[friend.level] : null}
        className={className}
      />
    </div>
  );
}
