import { useI18n } from "../../i18n/index.jsx";

const LEVELS = ["beginner", "intermediate", "advanced"];
// Idiomas que todavía no se pueden practicar: se muestran desactivados, como adelanto.
const SOON_LANGUAGES = ["fr", "it", "pt"];

function Chip({ selected, disabled, onClick, children, title }) {
  return (
    <button
      type="button"
      aria-pressed={disabled ? undefined : selected}
      disabled={disabled}
      title={title}
      onClick={onClick}
      className={`min-h-9 rounded-lg border-2 px-3 text-sm font-bold short:min-h-7 short:px-2 short:text-xs max-[1439px]:min-h-8 max-[1439px]:px-2.5 transition-colors duration-150 ease-out ${
        selected
          ? "border-primary-strong bg-primary-strong text-on-primary"
          : "border-outline hover:bg-surface"
      } ${disabled ? "cursor-not-allowed opacity-45" : ""}`}
    >
      {children}
    </button>
  );
}

function Group({ label, children }) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend className="mb-2 text-sm font-bold text-text-muted short:mb-1 short:text-xs">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2 short:gap-1.5">{children}</div>
    </fieldset>
  );
}

// Filtros de Descubrir (tablet y escritorio). Sólo front: nivel e intereses filtran a las personas
// que ya mandó el servidor. Se muestran todos los intereses, pero el servidor sólo manda los que la
// persona tiene en común con quien busca: elegir uno que no es propio no encuentra a nadie. El idioma es siempre el que aprendes (el servidor sólo trae personas
// nativas en ese idioma); los demás se ven desactivados con "Pronto". Borde punteado: es una
// propuesta para revisar con el equipo, como el aviso del plan.
export default function DiscoverFilters({ catalog, me, filters, onChange }) {
  const { t, lang } = useI18n();
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);
  const learning = catalog.languages.find((item) => item.code === me.learningLanguage);
  const toggle = (key, value) => {
    const current = filters[key];
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    onChange({ ...filters, [key]: next });
  };

  return (
    <section className="flex flex-col gap-5 rounded-card border-2 border-dashed border-outline/60 p-5 short:gap-2.5 short:p-3.5">
      <h2 className="font-display text-xl font-extrabold short:text-lg">{t("discover.filters")}</h2>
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
      {catalog.interests.length > 0 && (
        <Group label={t("discover.filterInterests")}>
          {catalog.interests.map((interest) => (
            <Chip
              key={interest.id}
              selected={filters.interests.includes(interest.id)}
              onClick={() => toggle("interests", interest.id)}
            >
              {nameOf(interest)}
            </Chip>
          ))}
        </Group>
      )}
    </section>
  );
}
