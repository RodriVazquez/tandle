import { CHARACTERS } from "../../components/characters.js";
import PokeImage from "../../components/PokeImage.jsx";
import { useI18n } from "../../i18n/index.jsx";

// Las tres ventajas de Plus, intercaladas con dibujitos (como en Duolingo Super): texto de un lado y,
// del otro, una tarjeta pastel con un personaje y un pedacito de la app.
const PERKS = [
  { key: "tutor", bg: "bg-sky", character: "eden" },
  { key: "translations", bg: "bg-lilac", character: "auri" },
  { key: "suggestions", bg: "bg-sage", character: "ceri" },
];

function TutorMock({ t }) {
  return (
    <div className="flex w-full max-w-80 flex-col gap-2.5">
      <p className="self-start rounded-bubble rounded-bl-md bg-cream px-4 py-2.5 font-semibold shadow-card">
        {t("plans.perks.tutor.mockTutor")}
      </p>
      <p className="self-end rounded-bubble rounded-br-md bg-ink px-4 py-2.5 font-semibold text-cream shadow-card">
        {t("plans.perks.tutor.mockMe")}
      </p>
    </div>
  );
}

function TranslationMock({ t }) {
  return (
    <div className="w-full max-w-80 rounded-bubble rounded-bl-md bg-cream px-4 py-3 shadow-card">
      <p className="font-semibold">
        {t("plans.perks.translations.mockOriginal")}
      </p>
      <p className="mt-2 border-t border-ink/15 pt-2 text-base text-ink/70">
        {t("plans.perks.translations.mockTranslated")}
      </p>
    </div>
  );
}

function SuggestionMock({ t }) {
  return (
    <div className="w-full max-w-80 rounded-tile bg-cream p-4 shadow-card">
      <p className="font-display text-lg leading-tight font-extrabold">
        {t("plans.perks.suggestions.mockQuestion")}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <span className="tm-tag border-ink">{t("plans.perks.suggestions.mockWord1")}</span>
        <span className="tm-tag border-ink">{t("plans.perks.suggestions.mockWord2")}</span>
      </div>
    </div>
  );
}

const MOCKS = { tutor: TutorMock, translations: TranslationMock, suggestions: SuggestionMock };

export default function PlusPerks() {
  const { t } = useI18n();
  return (
    <section aria-labelledby="plans-perks" className="mx-auto max-w-330 px-5 py-12 sm:px-8 lg:py-16">
      <h2 id="plans-perks" className="mb-12 text-center font-display text-mid font-black tm-scroll-in">
        {t("plans.perks.title")}
      </h2>
      <div className="flex flex-col gap-14 lg:gap-20">
        {PERKS.map(({ key, bg, character }, i) => {
          const Mock = MOCKS[key];
          return (
            <article key={key} className="grid items-center gap-8 tm-scroll-in lg:grid-cols-2 lg:gap-16">
              <div className={`flex flex-col gap-4 ${i % 2 ? "lg:order-2" : ""}`}>
                <span className="tm-chip self-start border-text">{t(`plans.perks.${key}.badge`)}</span>
                <h3 className="font-display text-hero font-black">{t(`plans.perks.${key}.title`)}</h3>
                <p className="max-w-120 text-xl leading-snug text-text-muted">
                  {t(`plans.perks.${key}.text`)}
                </p>
              </div>
              <div
                data-theme="light"
                aria-hidden="true"
                className={`tm-card flex min-h-80 items-center px-8 py-10 text-ink ${bg} ${i % 2 ? "justify-end" : "justify-start"}`}
              >
                <Mock t={t} />
                <PokeImage
                  src={CHARACTERS[character]}
                  className={`absolute -bottom-10 h-auto w-40 tm-float-soft-a sm:w-48 ${i % 2 ? "-left-4 -rotate-8" : "-right-4 rotate-8"}`}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
