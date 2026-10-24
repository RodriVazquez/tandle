import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

export const route = { path: "/practicar", layout: "app", guard: "onboarded" };

const entryClass = "flex min-h-11 flex-col gap-1 rounded-card bg-surface p-5 shadow-card";

function FlashcardsEntry() {
  const { t } = useI18n();
  const queue = useQuery({
    queryKey: ["flashcards", "queue"],
    queryFn: () => api.get("/api/flashcards/queue"),
  });
  let detail = t("common.loading");
  if (queue.isError) {
    detail = t("common.error");
  } else if (queue.data) {
    const count = queue.data.due.length + queue.data.fresh.length;
    detail = count === 0 ? t("practice.flashcardsDone") : t("practice.flashcardsToday", { count });
  }
  return (
    <Link to="/practicar/tarjetas" className={entryClass}>
      <h2 className="text-xl font-semibold">{t("practice.flashcards")}</h2>
      <p className="text-text-muted">{detail}</p>
    </Link>
  );
}

function TutorEntry() {
  const { t } = useI18n();
  const status = useQuery({ queryKey: ["ai", "status"], queryFn: () => api.get("/api/ai/status") });
  let detail = t("common.loading");
  if (status.isError) {
    detail = t("common.error");
  } else if (status.data) {
    detail = t("practice.tutorToday", { count: status.data.remainingToday });
  }
  return (
    <Link to="/practicar/tutor" className={entryClass}>
      <h2 className="text-xl font-semibold">{t("practice.tutor")}</h2>
      <p className="text-text-muted">{detail}</p>
    </Link>
  );
}

export default function PracticePage() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t("nav.practice")}</h1>
      <FlashcardsEntry />
      <TutorEntry />
    </div>
  );
}
