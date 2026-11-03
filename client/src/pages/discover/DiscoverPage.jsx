import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import MatchModal from "../../components/MatchModal.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import { useMediaQuery } from "../../lib/useMediaQuery.js";
import CandidateAbout from "./CandidateAbout.jsx";
import CandidateHero from "./CandidateHero.jsx";
import DiscoverEmpty from "./DiscoverEmpty.jsx";
import DiscoverMobile from "./DiscoverMobile.jsx";
import {
  DISCOVER_KEY,
  matchesFilters,
  NO_FILTERS,
  useDecision,
  useDecisionKeys,
} from "./discoverState.js";
import FiltersControl from "./FiltersControl.jsx";

export const route = { path: "/descubrir", layout: "app", guard: "placed" };

function Skeleton() {
  const { t } = useI18n();
  return (
    <div
      role="status"
      aria-label={t("common.loading")}
      className="h-99 animate-pulse rounded-card bg-surface"
    />
  );
}

// Descubrir: una persona por vez para pasar o querer practicar. El alto de la tarjeta se ajusta a
// la ventana para que la página no tenga scroll.
export default function DiscoverPage() {
  const { t } = useI18n();
  const me = useMe().data;
  const feed = useQuery({ queryKey: DISCOVER_KEY, queryFn: () => api.get("/api/discover") });
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });
  const like = useDecision("like");
  const pass = useDecision("pass");
  const [filters, setFilters] = useState(NO_FILTERS);
  // Decisión en curso: la tarjeta sale volando y recién al terminar se registra el like o el pase.
  const [leaving, setLeaving] = useState(null);

  const visible = feed.data?.filter((item) => matchesFilters(item, filters));
  const candidate = visible?.[0];
  const filteredOut = feed.data?.length > 0 && visible?.length === 0;
  const failed = feed.isError || catalog.isError || like.isError || pass.isError;
  function decide(direction) {
    if (!candidate || leaving) {
      return;
    }
    setLeaving({ direction, candidate });
  }

  function finishLeave() {
    if (!leaving) {
      return;
    }
    const { direction, candidate: decided } = leaving;
    setLeaving(null);
    (direction === "right" ? like : pass).mutate(decided);
  }

  useDecisionKeys(
    candidate ? () => decide("left") : null,
    candidate ? () => decide("right") : null,
  );

  const tablet = useMediaQuery("(min-width: 768px)");
  const leavingDirection = leaving?.candidate.id === candidate?.id ? leaving?.direction : null;

  // Cargando, error, sin resultados por filtro y lista vacía: igual en todos los tamaños.
  const status = (
    <>
      {(feed.isPending || catalog.isPending) && !failed && <Skeleton />}
      {failed && (
        <div className="flex flex-col gap-3 rounded-tile bg-surface p-5">
          <p role="alert" className="font-semibold text-danger">
            {t("common.error")}
          </p>
          <button
            type="button"
            onClick={() => {
              like.reset();
              pass.reset();
              feed.refetch();
              catalog.refetch();
            }}
            className="tm-btn border-2 border-outline"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {filteredOut && (
        <div className="flex flex-col items-start gap-3 rounded-card bg-raised p-6 shadow-soft">
          <p role="status" className="text-lg font-semibold">
            {t("discover.noFilterMatch")}
          </p>
          <button
            type="button"
            onClick={() => setFilters(NO_FILTERS)}
            className="tm-btn border-2 border-outline"
          >
            {t("discover.clearFilters")}
          </button>
        </div>
      )}
      {feed.data && catalog.data && feed.data.length === 0 && <DiscoverEmpty />}
    </>
  );

  // Celular: tarjeta más baja, botones centrados debajo, "Sobre …" y filtros en una ventana.
  if (!tablet) {
    return (
      <DiscoverMobile
        status={status}
        candidate={candidate}
        catalog={catalog.data}
        me={me}
        filters={filters}
        onFiltersChange={setFilters}
        onClearFilters={() => setFilters(NO_FILTERS)}
        leaving={leavingDirection}
        onLeft={finishLeave}
        onPass={() => decide("left")}
        onLike={() => decide("right")}
        modal={<MatchModal />}
      />
    );
  }

  // Tablet y escritorio: arriba el título y "Filtros"; abajo la tarjeta (con los botones adentro) a
  // la izquierda y "Sobre …" a la derecha. En escritorio (y tablet apaisada) las dos tienen el mismo
  // alto, ajustado a la pantalla; en tablet vertical la tarjeta mantiene el formato selfie y "Sobre …"
  // crece con su contenido.
  return (
    <div className="-mb-6 flex flex-col gap-5 overflow-x-clip short:gap-3">
      <div className="flex items-center justify-between gap-4">
        <PageHeader title={t("nav.discover")} />
        {me && catalog.data && (
          <FiltersControl
            catalog={catalog.data}
            me={me}
            filters={filters}
            onChange={setFilters}
            onClear={() => setFilters(NO_FILTERS)}
          />
        )}
      </div>
      {status}
      {candidate && catalog.data && (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-6 lg:h-[clamp(26rem,calc(100dvh-14rem),46rem)] lg:items-stretch lg:gap-8">
          <CandidateHero
            key={candidate.id}
            candidate={candidate}
            leaving={leavingDirection}
            onLeft={finishLeave}
            onPass={() => decide("left")}
            onLike={() => decide("right")}
          />
          <div key={`about-${candidate.id}`} className="min-h-0 animate-card-in">
            <CandidateAbout candidate={candidate} catalog={catalog.data} />
          </div>
        </div>
      )}
      <MatchModal />
    </div>
  );
}
