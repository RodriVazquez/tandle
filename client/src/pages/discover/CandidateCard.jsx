import { cardBackground, characterImage } from "../../components/characters.js";
import IntroAudioPlayer from "../../components/IntroAudioPlayer.jsx";
import { useI18n } from "../../i18n/index.jsx";

// Tarjeta del candidato: tarjeta pastel con nombre y edad, ciudad (si el servidor la manda),
// el personaje recortado abajo a la derecha (o la foto) y los chips de idioma y nivel.
// Debajo, su frase entre comillas y los intereses en común.

// Decorativo, sólo para la presentación: la app guarda un único idioma a aprender. Algunos perfiles
// demo muestran un segundo idioma (de los de la landing), buscado por su nombre; el resto, ninguno.
const DEMO_EXTRA_LANGUAGE = { Lucía: "it", Mateo: "ja", Emma: "pt", Olivia: "ko" };

export default function CandidateCard({ candidate, catalog }) {
  const { t, lang } = useI18n();
  const language = (code) => catalog.languages.find((l) => l.code === code);
  const native = language(candidate.nativeLanguage);
  const learning = language(candidate.learningLanguage);
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);
  const shared = catalog.interests.filter((i) => candidate.sharedInterestIds.includes(i.id));
  const usePhoto = candidate.hasPhoto && candidate.id;
  const extraLanguage = DEMO_EXTRA_LANGUAGE[candidate.displayName];

  return (
    <article data-testid="candidate" className="flex min-h-0 flex-1 flex-col gap-3.5">
      <div
        className={`tm-card max-h-99 min-h-72 flex-1 short:min-h-56 ${cardBackground(candidate.avatarPreset)}`}
      >
        {usePhoto ? (
          <img
            src={`/api/users/${candidate.id}/avatar`}
            alt={candidate.displayName}
            className="absolute -right-6 -bottom-6 h-60 w-60 rotate-6 rounded-card object-cover"
          />
        ) : (
          <img
            src={characterImage(candidate.avatarPreset)}
            alt=""
            className="absolute -right-8.5 -bottom-12 w-67.5 -rotate-6 short:w-52"
          />
        )}
        <div className="absolute inset-x-6 top-6 flex flex-col gap-1.5">
          <h2 className="font-display text-hero font-extrabold break-words">
            {candidate.displayName}
            {candidate.age != null && (
              <>
                , <span className="block short:inline">{candidate.age}</span>
              </>
            )}
          </h2>
          {candidate.city && <p className="text-lg font-semibold">{candidate.city}</p>}
        </div>
        <dl className="absolute bottom-6 left-6 m-0 flex flex-col gap-2.5">
          <div className="flex flex-col items-start gap-1">
            <dt className="font-display text-lg leading-none font-extrabold tracking-tight">
              {t("discover.speaksLabel")}
            </dt>
            <dd className="m-0 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-ink px-3.5 py-1.5 text-sm font-bold text-cream">
                {nameOf(native)}
              </span>
            </dd>
          </div>
          <div className="flex flex-col items-start gap-1">
            <dt className="font-display text-lg leading-none font-extrabold tracking-tight">
              {t("discover.learningLabel")}
            </dt>
            <dd className="m-0 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-ink px-3.5 py-1.5 text-sm font-bold text-cream">
                {nameOf(learning)}
              </span>
              {extraLanguage && (
                <span className="rounded-full bg-ink px-3.5 py-1.5 text-sm font-bold text-cream">
                  {t(`discover.extraLanguage.${extraLanguage}`)}
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>
      <div className="flex flex-col gap-3 rounded-tile bg-surface px-4 py-3.5 short:gap-2.5 short:py-3">
        {shared.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="mr-1 text-sm font-bold text-text-muted">{t("discover.shared")}</h3>
            <ul className="flex flex-wrap gap-2">
              {shared.map((interest) => (
                <li
                  key={interest.id}
                  className="rounded-lg border-2 border-outline px-3 py-1 text-sm font-bold"
                >
                  {nameOf(interest)}
                </li>
              ))}
            </ul>
          </div>
        )}
        {candidate.introAudioMs && (
          <IntroAudioPlayer
            userId={candidate.id}
            durationMs={candidate.introAudioMs}
            name={candidate.displayName}
          />
        )}
        {/* Si la persona no escribió nada, se muestra un texto decorativo de muestra (sólo visual,
            para la presentación; no viene de la base). */}
        <p className="text-sm leading-snug font-medium">
          {t("discover.quote", { text: candidate.bio || t("discover.decorativeBio") })}
        </p>
      </div>
    </article>
  );
}
