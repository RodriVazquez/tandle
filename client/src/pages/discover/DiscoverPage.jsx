import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import MatchModal, { showMatch } from "../../components/MatchModal.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import { useMediaQuery } from "../../lib/useMediaQuery.js";
import CandidateAbout from "./CandidateAbout.jsx";
import CandidateCard from "./CandidateCard.jsx";
import CandidateHero from "./CandidateHero.jsx";
import DecisionButtons from "./DecisionButtons.jsx";
import DiscoverEmpty from "./DiscoverEmpty.jsx";
import DiscoverFilterBar from "./DiscoverFilterBar.jsx";
import DiscoverFilters from "./DiscoverFilters.jsx";

export const route = { path: "/descubrir", layout: "app", guard: "placed" };

const DISCOVER_KEY = ["discover"];

// Like y pass optimistas: la tarjeta sale al instante y vuelve si el servidor falla.
function useDecision(kind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (candidate) => api.post(`/api/discover/${candidate.id}/${kind}`),
    onMutate: async (candidate) => {
      await queryClient.cancelQueries({ queryKey: DISCOVER_KEY });
      const previous = queryClient.getQueryData(DISCOVER_KEY);
      queryClient.setQueryData(DISCOVER_KEY, (list = []) =>
        list.filter((item) => item.id !== candidate.id),
      );
      return { previous };
    },
    onError: (_error, _candidate, context) => {
      queryClient.setQueryData(DISCOVER_KEY, context?.previous);
    },
    onSuccess: (data, candidate) => {
      if (data?.matched) {
        showMatch(data.matchId, candidate);
        queryClient.invalidateQueries({ queryKey: ["friends"] });
      }
    },
  });
}

const NO_FILTERS = { levels: [], interests: [] };

// Filtros sólo del front (tablet y escritorio): nivel e intereses en común. Vacío = todos.
function matchesFilters(candidate, filters) {
  const levelOk = filters.levels.length === 0 || filters.levels.includes(candidate.level);
  const interestOk =
    filters.interests.length === 0 ||
    filters.interests.some((id) => candidate.sharedInterestIds.includes(id));
  return levelOk && interestOk;
}

// Atajos de teclado: ← pasa y → quiere practicar. No actúan mientras se escribe en un campo ni con
// un diálogo abierto (por ejemplo, el de match).
function useDecisionKeys(onPass, onLike) {
  useEffect(() => {
    function onKeyDown(event) {
      const target = event.target;
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        target.closest?.("input, textarea, select, [contenteditable]") ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }
      if (event.key === "ArrowLeft") {
        onPass?.();
      } else if (event.key === "ArrowRight") {
        onLike?.();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onPass, onLike]);
}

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

  const desktop = useMediaQuery("(min-width: 1024px)");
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

  // Escritorio: filtros en una barra arriba; abajo la tarjeta (con los botones adentro) a la
  // izquierda y "Sobre …" a lo ancho a la derecha.
  if (desktop) {
    return (
      <div className="-mb-6 flex flex-col gap-5 overflow-x-clip short:gap-3">
        <PageHeader title={t("nav.discover")} />
        {me && catalog.data && (
          <DiscoverFilterBar
            catalog={catalog.data}
            me={me}
            filters={filters}
            onChange={setFilters}
          />
        )}
        {status}
        {candidate && catalog.data && (
          <div className="grid grid-cols-[minmax(0,26rem)_minmax(0,1fr)] items-center gap-8 xl:grid-cols-[minmax(0,30rem)_minmax(0,1fr)]">
            <CandidateHero
              key={candidate.id}
              candidate={candidate}
              leaving={leavingDirection}
              onLeft={finishLeave}
              onPass={() => decide("left")}
              onLike={() => decide("right")}
            />
            <div key={`about-${candidate.id}`} className="animate-card-in">
              <CandidateAbout candidate={candidate} catalog={catalog.data} />
            </div>
          </div>
        )}
        <MatchModal />
      </div>
    );
  }

  // Celular y tablet: la tarjeta con sus datos y los dos botones redondos debajo; en tablet, los
  // filtros a la izquierda.
  return (
    <div className="flex flex-1 flex-col gap-3.5 overflow-x-clip md:grid md:flex-none md:grid-cols-[16rem_minmax(0,1fr)] md:content-start md:items-start md:gap-x-8 md:gap-y-5">
      <div className="md:col-span-full">
        <PageHeader title={t("nav.discover")} />
      </div>
      <div className="hidden md:block">
        {me && catalog.data && (
          <DiscoverFilters catalog={catalog.data} me={me} filters={filters} onChange={setFilters} />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3.5 md:gap-4">
        {status}
        {candidate && catalog.data && (
          <>
            <CandidateCard
              key={candidate.id}
              candidate={candidate}
              catalog={catalog.data}
              leaving={leavingDirection}
              onLeft={finishLeave}
            />
            <DecisionButtons onPass={() => decide("left")} onLike={() => decide("right")} />
          </>
        )}
      </div>
      <MatchModal />
    </div>
  );
}
