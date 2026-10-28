import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import Chevron from "../../components/Chevron.jsx";
import { CHARACTERS } from "../../components/characters.js";
import PageHeader from "../../components/PageHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

export const route = { path: "/practicar", layout: "app", guard: "onboarded" };

// Tarjeta grande de práctica: título, detalle, chip y botón; el personaje asoma por la esquina.
function EntryCard({ to, bg, character, title, detail, chip, action }) {
  return (
    <Link
      to={to}
      className={`tm-card group block min-h-52 flex-1 short:min-h-44 transition-transform duration-200 ease-smooth hover:-translate-y-1 active:scale-99 ${bg}`}
    >
      <img
        src={character.src}
        alt=""
        className={`pointer-events-none absolute ${character.className}`}
      />
      <span className="absolute inset-x-6 top-6 flex flex-col gap-1.5">
        <h2 className="font-display text-card font-extrabold">{title}</h2>
        <span className="text-lg font-semibold">{detail}</span>
      </span>
      <span className="absolute bottom-6 left-6 flex flex-col items-start gap-2.5">
        {chip && <span className="tm-chip border-ink short:hidden">{chip}</span>}
        <span className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-ink px-5.5 text-lg font-extrabold text-cream">
          {action}
          <Chevron />
        </span>
      </span>
    </Link>
  );
}

function FlashcardsEntry() {
  const { t } = useI18n();
  const queue = useQuery({
    queryKey: ["flashcards", "queue"],
    queryFn: () => api.get("/api/flashcards/queue"),
  });
  let detail = t("common.loading");
  let chip = null;
  if (queue.isError) {
    detail = t("common.error");
  } else if (queue.data) {
    const count = queue.data.due.length + queue.data.fresh.length;
    detail = count === 0 ? t("practice.flashcardsDone") : t("practice.flashcardsToday", { count });
    chip = count === 0 ? null : t("practice.flashcardsChip", { count });
  }
  return (
    <EntryCard
      to="/practicar/tarjetas"
      bg="bg-mustard"
      character={{
        src: CHARACTERS.rue,
        className: "-right-1.5 -bottom-17.5 w-62.5 rotate-8 tm-float-soft-a",
      }}
      title={t("practice.flashcards")}
      detail={detail}
      chip={chip}
      action={t("practice.review")}
    />
  );
}

function TutorEntry() {
  const { t } = useI18n();
  const status = useQuery({ queryKey: ["ai", "status"], queryFn: () => api.get("/api/ai/status") });
  let detail = t("common.loading");
  let chip = null;
  if (status.isError) {
    detail = t("common.error");
  } else if (status.data) {
    detail = t("practice.tutorToday", { count: status.data.remainingToday });
    chip = t("practice.tutorChip", { count: status.data.remainingToday });
  }
  return (
    <EntryCard
      to="/practicar/tutor"
      bg="bg-sky"
      character={{
        src: CHARACTERS.eden,
        className: "-right-7.5 -bottom-14.5 w-65.5 -rotate-6 tm-float-soft-b",
      }}
      title={t("practice.tutor")}
      detail={detail}
      chip={chip}
      action={t("tutor.start")}
    />
  );
}

export default function PracticePage() {
  const { t } = useI18n();
  return (
    <div className="flex flex-1 flex-col gap-3.5">
      <PageHeader title={t("nav.practice")} streak />
      <FlashcardsEntry />
      <TutorEntry />
    </div>
  );
}
