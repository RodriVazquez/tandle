import { cardBackground, characterImage } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";

// Tarjeta del candidato: tarjeta pastel con nombre y edad, ciudad (si el servidor la manda),
// el personaje recortado abajo a la derecha (o la foto, vertical 3:4 porque las fotos suelen
// sacarse así) y los chips de idioma y nivel. En tablet y escritorio la tarjeta es vertical (4:5).
// Debajo, su frase entre comillas y los intereses en común (en escritorio van en CandidateAbout).

// Decorativo, sólo para la presentación: la app guarda un único idioma a aprender. Algunos perfiles
// demo muestran un segundo idioma (de los de la landing), buscado por su nombre; el resto, ninguno.
const DEMO_EXTRA_LANGUAGE = { Lucía: "it", Mateo: "ja", Emma: "pt", Olivia: "ko" };

// `leaving`: "left" | "right" mientras la tarjeta sale volando tras la decisión; al terminar avisa con
// `onLeft`. Al aparecer, entra con un fundido que crece apenas.
const LEAVE_CLASS = { left: "animate-swipe-left", right: "animate-swipe-right" };

export default function CandidateCard({ candidate, catalog, leaving = null, onLeft }) {
  const { t, lang } = useI18n();
  const language = (code) => catalog.languages.find((l) => l.code === code);
  const native = language(candidate.nativeLanguage);
  const learning = language(candidate.learningLanguage);
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);
  const shared = catalog.interests.filter((i) => candidate.sharedInterestIds.includes(i.id));
  const usePhoto = candidate.hasPhoto && candidate.id;
  const extraLanguage = DEMO_EXTRA_LANGUAGE[candidate.displayName];

  return (
    <article
      data-testid="candidate"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName.startsWith("swipe-")) {
          onLeft?.();
        }
      }}
      className={`flex min-h-0 flex-1 flex-col gap-3.5 md:flex-none ${
        leaving ? `pointer-events-none ${LEAVE_CLASS[leaving]}` : "animate-card-in"
      }`}
    >
      {/* En tablet y escritorio asoma por arriba la tarjeta de atrás (sólo decoración). */}
      <div className="relative flex min-h-0 flex-1 flex-col md:flex-none md:pt-3">
        <span
          aria-hidden="true"
          className="absolute top-0 right-[5%] left-[4%] hidden h-14 -rotate-1 rounded-t-card bg-linear-to-r from-lilac to-sky md:block"
        />
        <div
          className={`tm-card max-h-99 min-h-72 flex-1 short:min-h-56 md:h-[clamp(16rem,calc(100dvh-28rem),40rem)] md:max-h-none md:min-h-0 md:flex-none lg:h-[clamp(16rem,calc(100dvh-20rem),46rem)] md:flex md:flex-col md:justify-between md:gap-4 md:p-[clamp(1.5rem,6cqh,3rem)] md:[container-type:size] ${cardBackground(candidate.avatarPreset)}`}
        >
          {usePhoto ? (
            <img
              src={`/api/users/${candidate.id}/avatar`}
              alt={candidate.displayName}
              className="absolute right-4 bottom-4 aspect-[3/4] h-56 rotate-3 rounded-tile border-4 border-cream object-cover shadow-soft short:h-44 md:right-[8%] md:bottom-8 md:h-[72%]"
            />
          ) : (
            <img
              src={characterImage(candidate.avatarPreset)}
              alt=""
              className="absolute -right-10 -bottom-14 w-76 -rotate-6 short:w-58 md:-right-[6%] md:bottom-0 md:w-[55%] md:max-w-none md:translate-y-[18%] md:short:w-[55%]"
            />
          )}
          <div className="absolute inset-x-6 top-6 flex flex-col gap-1.5 md:relative md:inset-auto md:gap-[clamp(0.25rem,1.5cqh,0.75rem)]">
            <h2 className="font-display text-hero font-extrabold break-words md:text-[clamp(48px,min(25cqh,15cqw),124px)] md:leading-[0.88]">
              {candidate.displayName}
              {candidate.age != null && (
                <>
                  , <span className="block short:inline md:short:block">{candidate.age}</span>
                </>
              )}
            </h2>
            {candidate.city && (
              <p className="text-lg font-semibold md:text-[clamp(16px,3.4cqh,24px)]">
                {candidate.city}
              </p>
            )}
          </div>
          <dl className="absolute bottom-6 left-6 m-0 flex flex-col gap-3 md:relative md:inset-auto md:gap-[clamp(0.5rem,2cqh,0.875rem)]">
            <div className="flex flex-col items-start gap-1.5">
              <dt className="font-display text-lg leading-none font-extrabold tracking-tight">
                {t("discover.speaksLabel")}
              </dt>
              <dd className="m-0 flex flex-wrap gap-1.5">
                <span className="rounded-chip bg-ink px-3 py-1.5 text-sm leading-tight font-bold text-cream">
                  {nameOf(native)}
                </span>
              </dd>
            </div>
            <div className="flex flex-col items-start gap-1.5">
              <dt className="font-display text-lg leading-none font-extrabold tracking-tight">
                {t("discover.learningLabel")}
              </dt>
              <dd className="m-0 flex flex-wrap gap-1.5">
                <span className="rounded-chip bg-ink px-3 py-1.5 text-sm leading-tight font-bold text-cream">
                  {nameOf(learning)}
                </span>
                {extraLanguage && (
                  <span className="rounded-chip bg-ink px-3 py-1.5 text-sm leading-tight font-bold text-cream">
                    {t(`discover.extraLanguage.${extraLanguage}`)}
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </div>
      <div className="flex flex-col gap-3 rounded-tile bg-surface px-4 py-3.5 short:gap-2.5 short:py-3 lg:hidden">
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
        {/* Si la persona no escribió nada, se muestra un texto decorativo de muestra (sólo visual,
            para la presentación; no viene de la base). */}
        <p className="text-sm leading-snug font-medium">
          {t("discover.quote", { text: candidate.bio || t("discover.decorativeBio") })}
        </p>
      </div>
    </article>
  );
}
