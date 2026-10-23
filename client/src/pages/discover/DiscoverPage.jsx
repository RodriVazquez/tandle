import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import MatchModal, { showMatch } from "../../components/MatchModal.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import CandidateCard from "./CandidateCard.jsx";

export const route = { path: "/descubrir", layout: "app", guard: "placed" };

const DISCOVER_KEY = ["discover"];

const roundButton =
  "flex h-14 w-14 items-center justify-center rounded-full text-2xl shadow-card transition-transform duration-150 ease-out active:scale-90 disabled:opacity-50";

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
      className="h-72 animate-pulse rounded-card bg-surface shadow-card"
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
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t("nav.discover")}</h1>
      {(feed.isPending || catalog.isPending) && !failed && <Skeleton />}
      {failed && (
        <div className="flex flex-col gap-3 rounded-card bg-surface p-5">
          <p role="alert" className="text-danger">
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
            className="min-h-11 rounded-full border border-border px-6 font-semibold"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {feed.data && catalog.data && !candidate && (
        <div className="flex flex-col gap-3 rounded-card bg-surface p-5">
          <p>{t("discover.empty")}</p>
          <Link
            to="/practicar"
            className="inline-flex min-h-11 items-center text-primary underline"
          >
            {t("discover.practice")}
          </Link>
        </div>
      )}
      {candidate && catalog.data && (
        <>
          <CandidateCard key={candidate.id} candidate={candidate} catalog={catalog.data} />
          <div className="flex justify-center gap-8">
            <button
              type="button"
              aria-label={t("discover.pass")}
              onClick={() => pass.mutate(candidate)}
              className={`${roundButton} border border-border bg-surface text-text`}
            >
              <span aria-hidden="true">✕</span>
            </button>
            <button
              type="button"
              aria-label={t("discover.like")}
              onClick={() => like.mutate(candidate)}
              className={`${roundButton} bg-accent text-on-primary`}
            >
              <span aria-hidden="true">♥</span>
            </button>
          </div>
        </>
      )}
      <MatchModal />
    </div>
  );
}
