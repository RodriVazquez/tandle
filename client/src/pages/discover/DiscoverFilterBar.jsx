import { useEffect, useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { useMediaQuery } from "../../lib/useMediaQuery.js";

const LEVELS = ["beginner", "intermediate", "advanced"];
// Idiomas que todavía no se pueden practicar: se muestran desactivados, como adelanto.
const SOON_LANGUAGES = ["fr", "it", "pt"];
// Intereses visibles en la barra (menos en pantallas angostas, así entra en una fila); el resto se
// abre con "+N más".
const VISIBLE_INTERESTS = { wide: 4, medium: 2, narrow: 1 };

function Chip({ selected, disabled, onClick, children, title, dashed = false }) {
  return (
    <button
      type="button"
      aria-pressed={disabled || dashed ? undefined : selected}
      disabled={disabled}
      title={title}
      onClick={onClick}
      className={`min-h-7 rounded-full border-2 px-3 text-sm font-bold whitespace-nowrap transition-colors duration-150 ease-out ${
        selected
          ? "border-primary-strong bg-primary-strong text-on-primary"
          : `${dashed ? "border-dashed" : ""} border-outline hover:bg-surface`
      } ${disabled ? "cursor-not-allowed opacity-45" : ""}`}
    >
      {children}
    </button>
  );
}

function Group({ label, children }) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col border-0 p-0">
      <legend className="mb-1 text-xs font-bold text-text-muted">{label}</legend>
      <div className="relative flex items-center gap-1.5">{children}</div>
    </fieldset>
  );
}

// Filtros de Descubrir en escritorio: una barra horizontal (punteada: propuesta para revisar con el
// equipo) con idioma, nivel e intereses separados por una línea. Sólo front, como DiscoverFilters:
// el servidor sólo manda los intereses en común, así que elegir uno que no es propio no encuentra a
// nadie. Los intereses que no entran se abren con "+N más".
export default function DiscoverFilterBar({ catalog, me, filters, onChange }) {
  const { t, lang } = useI18n();
  const [more, setMore] = useState(false);
  const wide = useMediaQuery("(min-width: 1440px)");
  const medium = useMediaQuery("(min-width: 1200px)");
  const visibleCount = wide
    ? VISIBLE_INTERESTS.wide
    : medium
      ? VISIBLE_INTERESTS.medium
      : VISIBLE_INTERESTS.narrow;
  // Escape cierra la lista de intereses extra.
  useEffect(() => {
    if (!more) {
      return undefined;
    }
    const onKeyDown = (event) => event.key === "Escape" && setMore(false);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [more]);
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);
  const learning = catalog.languages.find((item) => item.code === me.learningLanguage);
  const toggle = (key, value) => {
    const current = filters[key];
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    onChange({ ...filters, [key]: next });
  };
  const interestChip = (interest) => (
    <Chip
      key={interest.id}
      selected={filters.interests.includes(interest.id)}
      onClick={() => toggle("interests", interest.id)}
    >
      {nameOf(interest)}
    </Chip>
  );
  const shown = catalog.interests.slice(0, visibleCount);
  const hidden = catalog.interests.slice(visibleCount);

  return (
    <section className="flex items-center gap-x-5 rounded-card border-2 border-dashed border-outline/60 px-6 py-2">
      <h2 className="font-display text-lg font-extrabold">{t("discover.filters")}</h2>
      <Group label={t("discover.filterLanguage")}>
        <Chip selected disabled={false} onClick={() => {}}>
          {nameOf(learning)}
        </Chip>
        {SOON_LANGUAGES.filter((code) => code !== me.learningLanguage).map((code) => (
          <Chip key={code} disabled title={t("discover.filterSoon")}>
            {t(`discover.extraLanguage.${code}`)}
          </Chip>
        ))}
      </Group>
      <span aria-hidden="true" className="h-8 w-px self-end bg-border" />
      <Group label={t("discover.filterLevel")}>
        {LEVELS.map((level) => (
          <Chip
            key={level}
            selected={filters.levels.includes(level)}
            onClick={() => toggle("levels", level)}
          >
            {t(`level.${level}`)}
          </Chip>
        ))}
      </Group>
      <span aria-hidden="true" className="h-8 w-px self-end bg-border" />
      <Group label={t("discover.filterInterests")}>
        {shown.map(interestChip)}
        {hidden.length > 0 && (
          <Chip
            dashed
            selected={hidden.some((interest) => filters.interests.includes(interest.id))}
            onClick={() => setMore((value) => !value)}
          >
            {t("discover.moreInterests", { count: hidden.length })}
          </Chip>
        )}
        {more && (
          <>
            <button
              type="button"
              tabIndex={-1}
              aria-label={t("streak.close")}
              onClick={() => setMore(false)}
              className="fixed inset-0 z-30 cursor-default"
            />
            <div className="absolute top-full right-0 z-40 mt-2 flex w-80 animate-page-in flex-wrap gap-1.5 rounded-tile bg-raised p-3 shadow-modal">
              {hidden.map(interestChip)}
            </div>
          </>
        )}
      </Group>
    </section>
  );
}
