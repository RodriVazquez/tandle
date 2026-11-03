import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { CHARACTERS } from "../../components/characters.js";
import PageHeader from "../../components/PageHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import { useSavedWords } from "../../lib/savedWords.js";
import { useMediaQuery } from "../../lib/useMediaQuery.js";
import FlashCard from "./FlashCard.jsx";
import FlashCardDesktop from "./FlashCardDesktop.jsx";
import FlashcardsSide from "./FlashcardsSide.jsx";

export const route = { path: "/practicar/tarjetas", layout: "app", guard: "onboarded" };

const QUEUE_KEY = ["flashcards", "queue"];

// Barra de avance: un tramo por tarjeta; los ya vistos con el color fuerte (tinta en claro, mostaza
// en oscuro), como la píldora del nivel.
function ProgressBar({ position, total }) {
  return (
    <div aria-hidden="true" className="flex gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: los tramos son posiciones fijas.
          key={i}
          className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ease-out ${
            i < position ? "bg-primary-strong" : "bg-border"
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

  // Escritorio: la tarjeta grande a la izquierda y, a la derecha, el avance y el vocabulario guardado.
  const desktop = useMediaQuery("(min-width: 1024px)");
  if (desktop && card) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-baseline gap-5">
          <h1 className="tm-title md:text-mid">{t("flashcards.title")}</h1>
          <nav aria-label={t("session.breadcrumb")} className="text-sm font-bold text-text-muted">
            <Link to="/practicar" className="hover:text-text">
              {t("nav.practice")}
            </Link>
            <span aria-hidden="true"> › </span>
            <span className="text-text">{t("flashcards.title")}</span>
          </nav>
        </div>
        <div className="grid h-[calc(100dvh-14.5rem)] min-h-96 grid-cols-[minmax(0,1fr)_22rem] gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <FlashCardDesktop
            key={`${card.id}-${index}`}
            card={card}
            languageName={languageName}
            nativeName={nativeName}
            grading={grade.isPending || leaving}
            leaving={leaving}
            onLeft={nextCard}
            onGrade={(value) => grade.mutate(value)}
            saved={saved.isSaved(card.id)}
            onToggleSave={() => saved.toggle(card)}
          />
          <FlashcardsSide
            position={index + 1}
            total={cards.length}
            level={card.level}
            words={saved.words}
          />
        </div>
        {grade.error && (
          <p role="alert" className="font-semibold text-danger">
            {t("common.error")}
          </p>
        )}
      </div>
    );
  }

  // Celular y tablet: la pantalla mide justo el alto visible (menos los márgenes de AppShell y, en
  // tablet, la barra superior) y la tarjeta ocupa lo que queda, así no hay scroll.
  return (
    <div className="flex h-[calc(100dvh-7.375rem)] min-h-120 flex-col gap-3.5 short:gap-2.5 md:h-[calc(100dvh-4.5rem-1px-5.25rem)]">
      <PageHeader
        title={t("flashcards.title")}
        backTo="/practicar"
        backLabel={t("flashcards.back")}
      />
      {queue.isPending && (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="flex-1 animate-pulse rounded-card bg-surface"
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
        <div className="tm-card flex min-h-0 flex-1 flex-col gap-3 bg-mustard p-6">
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
          <div className="flex flex-col gap-3 short:gap-2">
            <div className="flex items-center justify-between gap-3">
              <p className="font-display text-lg font-extrabold">
                {t("flashcards.progress", { current: index + 1, total: cards.length })}
              </p>
              <span className="rounded-xl bg-primary-strong px-3.5 py-1.5 text-sm font-extrabold text-on-primary">
                {t(`level.${card.level}`)}
              </span>
            </div>
            <ProgressBar position={index + 1} total={cards.length} />
          </div>
          <FlashCard
            key={`${card.id}-${index}`}
            card={card}
            languageName={languageName}
            grading={grade.isPending || leaving}
            leaving={leaving}
            onLeft={nextCard}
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
