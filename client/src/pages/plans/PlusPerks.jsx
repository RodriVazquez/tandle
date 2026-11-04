import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { Spark } from "../session/SuggestionParts.jsx";

// Las tres ventajas de Plus, intercaladas con dibujitos (como en Duolingo Super): texto de un lado y,
// del otro, una tarjeta pastel con un pedacito de la app y un personaje que asoma apenas por abajo,
// con la cara siempre a la vista. En celular el personaje va debajo del ejemplo (no encima).
const PERKS = [
  { key: "tutor", bg: "bg-orange", character: "auri", side: "right" },
  { key: "translations", bg: "bg-lilac", character: "ceri", side: "left" },
  { key: "suggestions", bg: "bg-sage", character: "rue", side: "right" },
];

const appWindow = "w-full max-w-100 rounded-tile bg-cream p-4.5 text-ink shadow-modal";

function TutorMock({ t }) {
  return (
    <div className={`flex flex-col gap-2.5 ${appWindow}`}>
      <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-2">
        <strong className="font-display text-xl font-extrabold">
          {t("plans.perks.tutor.badge")}
        </strong>
        <span className="rounded-full bg-mustard/40 px-2.5 py-1 text-xs font-extrabold">
          {t("plans.perks.tutor.mockLeft")}
        </span>
      </div>
      <p
        lang="en"
        className="max-w-[80%] self-start rounded-bubble rounded-bl-md bg-surface px-4 py-2.5 text-base"
      >
        {t("plans.perks.tutor.mockTutor")}
      </p>
      <p
        lang="en"
        className="max-w-[80%] self-end rounded-bubble rounded-br-md bg-lilac px-4 py-2.5 text-base"
      >
        {t("plans.perks.tutor.mockMe")}
      </p>
      <p
        lang="en"
        className="max-w-[86%] self-start rounded-bubble rounded-bl-md bg-surface px-4 py-2.5 text-base"
      >
        {t("plans.perks.tutor.mockFixBefore")}
        <strong>{t("plans.perks.tutor.mockFixBold")}</strong>
        {t("plans.perks.tutor.mockFixAfter")}
      </p>
    </div>
  );
}

function TranslationMock({ t }) {
  return (
    <div className={`flex flex-col gap-2.5 ${appWindow}`}>
      <div className="flex items-end gap-2">
        <img src={CHARACTERS.fenn} alt="" className="h-auto w-9" />
        <div className="max-w-[84%] rounded-bubble rounded-bl-md bg-surface px-4 py-2.5 text-base">
          <div className="flex items-start gap-3">
            <span lang="en" className="flex-1">
              {t("plans.perks.translations.mockOriginal")}
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink/20">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4.5 w-4.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 5h8M8 3v2M10 5c-.8 3.6-3 6.4-6 8M6 9c1 1.8 2.6 3.2 4.5 4" />
                <path d="m12.5 21 4-10 4 10M14 17.5h5" />
              </svg>
            </span>
          </div>
          <p className="mt-2.5 border-t border-ink/15 pt-2.5 italic">
            {t("plans.perks.translations.mockTranslated")}
          </p>
        </div>
      </div>
      <p
        lang="en"
        className="max-w-[80%] self-end rounded-bubble rounded-br-md bg-lilac px-4 py-2.5 text-base"
      >
        {t("plans.perks.translations.mockReply")}
      </p>
    </div>
  );
}

// Igual que la tarjeta de sugerencias de la sesión (SuggestionInline), sin las palabras clave.
function SuggestionMock({ t }) {
  return (
    <div className={`flex flex-col gap-3 ${appWindow}`}>
      <span className="flex items-center gap-2 text-sm font-bold text-ink/70">
        <Spark className="h-4 w-4 text-orange" />
        {t("suggestion.title")}
      </span>
      <p lang="en" className="font-display text-xl leading-snug font-extrabold">
        {t("plans.perks.suggestions.mockQuestion")}
      </p>
      <p className="text-sm">{t("suggestion.plusHint")}</p>
      <div className="grid grid-cols-2 gap-2.5">
        <span className="flex min-h-12 items-center justify-center rounded-2xl bg-orange px-3 font-extrabold">
          {t("suggestion.use")}
        </span>
        <span className="flex min-h-12 flex-col items-center justify-center rounded-2xl bg-mustard px-3 text-center leading-tight font-extrabold">
          {t("suggestion.another")}
          <span className="text-xs font-semibold text-ink/70">
            {t("suggestion.leftMany", { count: 2 })}
          </span>
        </span>
      </div>
    </div>
  );
}

const MOCKS = { tutor: TutorMock, translations: TranslationMock, suggestions: SuggestionMock };

export default function PlusPerks() {
  const { t } = useI18n();
  return (
    <section
      aria-labelledby="plans-perks"
      className="mx-auto max-w-330 px-5 pt-12 pb-20 sm:px-8 lg:pt-16 lg:pb-24"
    >
      <h2
        id="plans-perks"
        className="mb-12 text-center font-display text-mid font-black tm-scroll-in"
      >
        {t("plans.perks.title")}
      </h2>
      <div className="flex flex-col gap-14 lg:gap-20">
        {PERKS.map(({ key, bg, character, side }, i) => {
          const Mock = MOCKS[key];
          const right = side === "right";
          return (
            <article
              key={key}
              className="grid items-center gap-8 tm-scroll-in lg:grid-cols-2 lg:gap-16"
            >
              <div className={`flex flex-col gap-4 ${i % 2 ? "lg:order-2" : ""}`}>
                <span className="tm-chip self-start border-text">
                  {t(`plans.perks.${key}.badge`)}
                </span>
                <h3 className="font-display text-hero font-black">
                  {t(`plans.perks.${key}.title`)}
                </h3>
                <p className="max-w-120 text-xl leading-snug text-text-muted">
                  {t(`plans.perks.${key}.text`)}
                </p>
              </div>
              <div
                data-theme="light"
                aria-hidden="true"
                className={`tm-card flex flex-col items-center px-5 pt-6 sm:min-h-80 sm:flex-row sm:px-8 sm:py-10 ${bg} ${right ? "sm:justify-start" : "sm:justify-end"}`}
              >
                <Mock t={t} />
                <PokeImage
                  src={CHARACTERS[character]}
                  className={`mt-4 -mb-5 h-auto w-28 tm-float-soft-a sm:absolute sm:-bottom-5 sm:m-0 sm:w-40 ${right ? "sm:right-3 sm:rotate-6" : "sm:left-3 sm:-rotate-6"}`}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
