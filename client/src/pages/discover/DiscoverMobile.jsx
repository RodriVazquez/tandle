import PageHeader from "../../components/PageHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import CandidateAbout from "./CandidateAbout.jsx";
import CandidateHero from "./CandidateHero.jsx";
import DecisionButtons from "./DecisionButtons.jsx";
import FiltersControl from "./FiltersControl.jsx";

// Descubrir en celular: arriba el título y "Filtros" (con cuántos hay activos), que abre la ventana
// de filtros en el centro. Debajo la tarjeta de la persona (más baja, con el nombre, la edad y la
// ciudad), los botones de pasar y quiero practicar centrados y, al bajar, "Sobre …".
export default function DiscoverMobile({
  status,
  candidate,
  catalog,
  me,
  filters,
  onFiltersChange,
  onClearFilters,
  leaving,
  onLeft,
  onPass,
  onLike,
  modal,
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-4 overflow-x-clip">
      <div className="flex items-center justify-between gap-3">
        <PageHeader title={t("nav.discover")} />
        {me && catalog && (
          <FiltersControl
            catalog={catalog}
            me={me}
            filters={filters}
            onChange={onFiltersChange}
            onClear={onClearFilters}
          />
        )}
      </div>
      {status}
      {candidate && catalog && (
        <div data-testid="candidate" className="flex flex-col gap-4">
          <CandidateHero
            key={candidate.id}
            mobile
            testId={null}
            candidate={candidate}
            leaving={leaving}
            onLeft={onLeft}
          />
          <DecisionButtons dark onPage onPass={onPass} onLike={onLike} />
          <div key={`about-${candidate.id}`} className="animate-card-in">
            <CandidateAbout compact candidate={candidate} catalog={catalog} />
          </div>
        </div>
      )}
      {modal}
    </div>
  );
}
