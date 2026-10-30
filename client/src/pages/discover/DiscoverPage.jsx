import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import Chevron from "../../components/Chevron.jsx";
import { CHARACTERS } from "../../components/characters.js";
import MatchModal, { showMatch } from "../../components/MatchModal.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import CandidateCard from "./CandidateCard.jsx";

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

export default function DiscoverPage() {
  const { t } = useI18n();
  const feed = useQuery({ queryKey: DISCOVER_KEY, queryFn: () => api.get("/api/discover") });
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });
  const like = useDecision("like");
  const pass = useDecision("pass");

  const candidate = feed.data?.[0];
  const failed = feed.isError || catalog.isError || like.isError || pass.isError;

  return (
    <div className="flex flex-1 flex-col gap-3.5">
      <PageHeader title={t("nav.discover")} />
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
      {feed.data && catalog.data && !candidate && (
        <div className="tm-card -top-14 my-auto flex min-h-127 flex-col short:top-0 short:min-h-99 gap-2 bg-lilac p-6">
          <img
            src={CHARACTERS.ode}
            alt=""
            className="pointer-events-none absolute -right-6 -bottom-10 w-52 -rotate-8 tm-float-ode"
          />
          <h2 className="relative font-display text-mid font-extrabold">
            <span className="mb-2 block">{t("discover.emptyOops")}</span>
            {t("discover.emptyTitle")}
          </h2>
          <p className="relative max-w-60 text-lg font-semibold">{t("discover.empty")}</p>
          <Link
            to="/practicar"
            className="tm-btn relative mt-auto w-fit border-2 border-mustard-edge bg-mustard bg-clip-padding text-ink"
          >
            {t("discover.practice")}
            <Chevron />
          </Link>
        </div>
      )}
      {candidate && catalog.data && (
        <>
          <CandidateCard key={candidate.id} candidate={candidate} catalog={catalog.data} />
          <div className="flex items-center justify-center gap-6">
            <button
              type="button"
              aria-label={t("discover.pass")}
              onClick={() => pass.mutate(candidate)}
              className="tm-press flex h-16 w-16 items-center justify-center rounded-full border-2 border-outline hover:bg-surface"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-6.5 w-6.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <button
              type="button"
              aria-label={t("discover.like")}
              onClick={() => like.mutate(candidate)}
              className="group tm-press flex h-16 w-16 items-center justify-center rounded-full bg-terracotta text-cream"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-7 w-7 origin-bottom fill-current group-hover:animate-heart-hop"
              >
                <path d="M12 21C5 16 2.5 12.4 2.5 8.9 2.5 6.2 4.6 4 7.3 4c1.9 0 3.6 1 4.7 2.7C13.1 5 14.8 4 16.7 4c2.7 0 4.8 2.2 4.8 4.9 0 3.5-2.5 7.1-9.5 12.1z" />
              </svg>
            </button>
          </div>
        </>
      )}
      <MatchModal />
    </div>
  );
}
