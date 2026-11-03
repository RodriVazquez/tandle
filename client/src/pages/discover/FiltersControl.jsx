import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import FiltersDialog from "./FiltersDialog.jsx";

function FiltersIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    >
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </svg>
  );
}

// Botón "Filtros" de Descubrir (con cuántos hay activos, en naranja) y la ventana de filtros en el
// centro que abre. Igual en celular, tablet y escritorio.
export default function FiltersControl({ catalog, me, filters, onChange, onClear }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const active = filters.levels.length + filters.interests.length;
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="tm-press flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border-2 border-outline px-3.5 font-bold md:min-h-12 md:px-5"
      >
        <FiltersIcon />
        {t("discover.filters")}
        {active > 0 && (
          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-orange px-1.5 text-sm font-extrabold text-ink">
            {active}
          </span>
        )}
      </button>
      {open && (
        <FiltersDialog
          catalog={catalog}
          me={me}
          filters={filters}
          onChange={onChange}
          onClear={onClear}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
