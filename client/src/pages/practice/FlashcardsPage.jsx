import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { CHARACTERS } from "../../components/characters.js";
import PageHeader from "../../components/PageHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import { useSavedWords } from "../../lib/savedWords.js";
import FlashCard from "./FlashCard.jsx";

export const route = { path: "/practicar/tarjetas", layout: "app", guard: "onboarded" };

const QUEUE_KEY = ["flashcards", "queue"];

// Barra de avance: un tramo por tarjeta, los ya vistos en mostaza.
function ProgressBar({ position, total }) {
  return (
    <div aria-hidden="true" className="flex gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: los tramos son posiciones fijas.
          key={i}
          className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ease-out ${
            i < position ? "bg-mustard" : "bg-border"
          }`}
        />
      ))}
    </div>
  );
}

export default function FlashcardsPage() {
  const { t, lang } = useI18n();
  const queryClient = useQueryClient();
  const me = useMe().data;
  const saved = useSavedWords(me?.id);
  const [index, setIndex] = useState(0);
  // Tras puntuar, la tarjeta sale del mazo con su animación y recién ahí pasa la siguiente.
  const [leaving, setLeaving] = useState(false);
  const queue = useQuery({ queryKey: QUEUE_KEY, queryFn: () => api.get("/api/flashcards/queue") });
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });
  const cards = queue.data ? [...queue.data.due, ...queue.data.fresh] : [];
  const card = cards[index];

  const grade = useMutation({
    mutationFn: (value) => api.post(`/api/flashcards/${card.id}/review`, { grade: value }),
    onSuccess: () => setLeaving(true),
  });

  async function nextCard() {
    setLeaving(false);
    if (index + 1 < cards.length) {
      setIndex(index + 1);
      return;
    }
    // Ronda terminada: la cola nueva sólo trae lo que todavía toca hoy.
    await queryClient.invalidateQueries({ queryKey: QUEUE_KEY });
    setIndex(0);
  }

  const language = catalog.data?.languages.find((item) => item.code === card?.language);
  const languageName = (lang === "en" ? language?.nameEn : language?.nameEs) ?? card?.language;
  // Idioma nativo, para la pregunta ("¿Qué significa en español?"); en español va en minúscula.
  const native = catalog.data?.languages.find((item) => item.code === me?.nativeLanguage);
  const nativeName =
    (lang === "en" ? native?.nameEn : native?.nameEs?.toLocaleLowerCase("es")) ??
    me?.nativeLanguage;

  return (
    <div className="flex flex-1 flex-col gap-3.5">
      <PageHeader
        title={t("flashcards.title")}
        backTo="/practicar"
        backLabel={t("flashcards.back")}
        streak
      />
      {queue.isPending && (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="h-123 animate-pulse rounded-card bg-surface"
        />
      )}
      {queue.isError && (
        <div className="flex flex-col gap-3 rounded-tile bg-surface p-5">
          <p className="font-semibold text-danger">{t("common.error")}</p>
          <button
            type="button"
            onClick={() => queue.refetch()}
            className="tm-btn border-2 border-outline"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {queue.data && !card && (
        <div className="tm-card flex min-h-99 flex-col gap-3 bg-mustard p-6">
          <img
            src={CHARACTERS.rue}
            alt=""
            className="pointer-events-none absolute -right-6 -bottom-14 w-56 rotate-8"
          />
          <p role="status" className="relative font-display text-mid font-extrabold">
            {t("flashcards.done")}
          </p>
          <Link to="/practicar" className="tm-btn relative mt-auto w-fit bg-ink text-cream">
            {t("flashcards.back")}
          </Link>
        </div>
      )}
      {card && (
        <>
          <div className="mt-0.5 flex flex-col gap-2.5">
            <p className="text-sm font-bold text-text-muted">
              {t("flashcards.progress", { current: index + 1, total: cards.length })} ·{" "}
              {t(`level.${card.level}`)}
            </p>
            <ProgressBar position={index + 1} total={cards.length} />
          </div>
          <FlashCard
            key={`${card.id}-${index}`}
            card={card}
            languageName={languageName}
            grading={grade.isPending || leaving}
            leaving={leaving}
            onLeft={nextCard}
            remaining={cards.length - index - 1}
            upcoming={cards[index + 1]}
            onGrade={(value) => grade.mutate(value)}
            nativeName={nativeName}
            saved={saved.isSaved(card.id)}
            onToggleSave={() => saved.toggle(card)}
          />
        </>
      )}
      {grade.error && (
        <p role="alert" className="font-semibold text-danger">
          {t("common.error")}
        </p>
      )}
    </div>
  );
}
