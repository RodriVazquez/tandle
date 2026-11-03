import { useId, useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { useDialogFocus } from "../../lib/useDialogFocus.js";
import { Chip, Group, LEVELS, SOON_LANGUAGES } from "./DiscoverFilters.jsx";

// Intereses a la vista antes de "+N más" (siempre se ven también los elegidos).
const VISIBLE_INTERESTS = 3;

// Filtros de Descubrir en celular: una ventana en el centro de la pantalla que aparece con una
// transición (el fondo se oscurece y la ventana crece apenas) y se cierra igual, al revés. Mismos
// filtros que en tablet y escritorio (sólo front). "Borrar todo" los quita; "Ver perfiles" cierra.
export default function FiltersDialog({ catalog, me, filters, onChange, onClear, onClose }) {
  const { t, lang } = useI18n();
  const titleId = useId();
  const [closing, setClosing] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const close = () => setClosing(true);
  const dialog = useDialogFocus(close);
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);
  const learning = catalog.languages.find((item) => item.code === me.learningLanguage);
  const toggle = (key, value) => {
    const current = filters[key];
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    onChange({ ...filters, [key]: next });
  };
  const interests = showAll
    ? catalog.interests
    : catalog.interests.filter(
        (interest, index) => index < VISIBLE_INTERESTS || filters.interests.includes(interest.id),
      );
  const hiddenCount = catalog.interests.length - interests.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label={t("common.close")}
        onClick={close}
        className={`absolute inset-0 cursor-default bg-scrim ${
          closing ? "animate-scrim-out" : "animate-scrim-in"
        }`}
      />
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={dialog.onKeyDown}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && event.animationName === "dialog-out") {
            onClose();
          }
        }}
        className={`relative flex max-h-[calc(100dvh-2rem)] w-full max-w-[420px] flex-col gap-5 overflow-y-auto rounded-card bg-raised p-6 shadow-modal ${
          closing ? "animate-dialog-out" : "animate-dialog-in"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-display text-2xl font-extrabold">
            {t("discover.filters")}
          </h2>
          <button
            type="button"
            onClick={onClear}
            className="min-h-11 px-1 text-sm font-bold hover:text-text-muted"
          >
            {t("discover.clearAll")}
          </button>
        </div>
        <Group label={t("discover.filterLanguage")}>
          <Chip large selected disabled={false} onClick={() => {}}>
            {nameOf(learning)}
          </Chip>
          {SOON_LANGUAGES.filter((code) => code !== me.learningLanguage).map((code) => (
            <Chip large key={code} disabled title={t("discover.filterSoon")}>
              {t(`discover.extraLanguage.${code}`)}
            </Chip>
          ))}
        </Group>
        <Group label={t("discover.filterLevel")}>
          {LEVELS.map((level) => (
            <Chip
              large
              key={level}
              selected={filters.levels.includes(level)}
              onClick={() => toggle("levels", level)}
            >
              {t(`level.${level}`)}
            </Chip>
          ))}
        </Group>
        {catalog.interests.length > 0 && (
          <Group label={t("discover.filterInterests")}>
            {interests.map((interest) => (
              <Chip
                large
                key={interest.id}
                selected={filters.interests.includes(interest.id)}
                onClick={() => toggle("interests", interest.id)}
              >
                {nameOf(interest)}
              </Chip>
            ))}
            {hiddenCount > 0 && (
              <Chip large dashed onClick={() => setShowAll(true)}>
                {t("discover.moreInterests", { count: hiddenCount })}
              </Chip>
            )}
          </Group>
        )}
        <button type="button" onClick={close} className="tm-btn bg-primary-strong text-on-primary">
          {t("discover.showProfiles")}
        </button>
      </div>
    </div>
  );
}
