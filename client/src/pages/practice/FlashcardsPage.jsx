import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

export const route = { path: "/practicar/tarjetas", layout: "app", guard: "onboarded" };

const GRADES = ["again", "hard", "good", "easy"];
const QUEUE_KEY = ["flashcards", "queue"];

function Card({ card, position, total, onGrade, grading }) {
  const { t } = useI18n();
  const [revealed, setRevealed] = useState(false);
  return (
    <section
      data-testid="flashcard"
      data-card-id={card.id}
      className="flex flex-col gap-4 rounded-card bg-surface p-6 shadow-card"
    >
      <p className="text-sm text-text-muted">
        {t("flashcards.progress", { current: position, total })} · {t(`level.${card.level}`)}
      </p>
      <h2
        data-testid="flashcard-word"
        lang={card.language}
        className="text-center text-2xl font-bold"
      >
        {card.word}
      </h2>
      {revealed ? (
        <>
          <div className="flex flex-col gap-2 text-center">
            <p data-testid="flashcard-translation" className="text-xl font-semibold text-primary">
              {card.translation}
            </p>
            <p lang={card.language} className="italic text-text-muted">
              {card.example}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {GRADES.map((grade) => (
              <button
                key={grade}
                type="button"
                disabled={grading}
                onClick={() => onGrade(grade)}
                className="min-h-11 rounded-full border border-border px-4 font-semibold disabled:opacity-50"
              >
                {t(`flashcards.grades.${grade}`)}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="min-h-11 rounded-full bg-primary-strong px-6 font-semibold text-on-primary"
        >
          {t("flashcards.reveal")}
        </button>
      )}
    </section>
  );
}

export default function FlashcardsPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [index, setIndex] = useState(0);
  const queue = useQuery({ queryKey: QUEUE_KEY, queryFn: () => api.get("/api/flashcards/queue") });
  const cards = queue.data ? [...queue.data.due, ...queue.data.fresh] : [];
  const card = cards[index];

  const grade = useMutation({
    mutationFn: (value) => api.post(`/api/flashcards/${card.id}/review`, { grade: value }),
    onSuccess: async () => {
      if (index + 1 < cards.length) {
        setIndex(index + 1);
        return;
      }
      // Ronda terminada: la cola nueva sólo trae lo que todavía toca hoy.
      await queryClient.invalidateQueries({ queryKey: QUEUE_KEY });
      setIndex(0);
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t("flashcards.title")}</h1>
      {queue.isPending && (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="h-56 animate-pulse rounded-card bg-surface"
        />
      )}
      {queue.isError && (
        <div className="flex flex-col gap-3">
          <p className="text-danger">{t("common.error")}</p>
          <button
            type="button"
            onClick={() => queue.refetch()}
            className="min-h-11 rounded-full border border-border px-6 font-semibold"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {queue.data && !card && (
        <div className="flex flex-col gap-3 rounded-card bg-surface p-6 text-center shadow-card">
          <p role="status" className="text-xl font-semibold">
            {t("flashcards.done")}
          </p>
          <Link
            to="/practicar"
            className="inline-flex min-h-11 items-center justify-center text-primary underline"
          >
            {t("flashcards.back")}
          </Link>
        </div>
      )}
      {card && (
        <Card
          key={`${card.id}-${index}`}
          card={card}
          position={index + 1}
          total={cards.length}
          grading={grade.isPending}
          onGrade={(value) => grade.mutate(value)}
        />
      )}
      {grade.error && (
        <p role="alert" className="text-danger">
          {t("common.error")}
        </p>
      )}
    </div>
  );
}
