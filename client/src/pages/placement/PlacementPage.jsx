import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import TopBar from "../../components/topbar/TopBar.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import PlacementResult from "./PlacementResult.jsx";

export const route = { path: "/nivel", layout: "bare", guard: "onboarded" };

function BackArrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

const backClass =
  "-ml-2 flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-150 ease-out active:scale-90";

// Una pregunta por pantalla: la etiqueta del idioma con "Pregunta N de 10", la barra de avance, la
// pregunta y las opciones en tarjetas (la elegida se marca en naranja con un tilde). La flecha de
// arriba vuelve a la pregunta anterior (en la primera, a Perfil si viene a repetir el test). Las
// respuestas viajan juntas al final y el puntaje lo calcula el servidor.
function Quiz({ questions, languageName, canLeave }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [index, setIndex] = useState(0);
  const [choices, setChoices] = useState({});

  const submit = useMutation({
    mutationFn: () =>
      api.post("/api/placement", {
        answers: questions.map((q) => ({ questionId: q.id, choice: choices[q.id] })),
      }),
    onSuccess: (data) => queryClient.setQueryData(["me"], data.user),
  });

  if (submit.data) {
    return (
      <>
        {canLeave && (
          <Link to="/perfil" aria-label={t("placement.back")} className={backClass}>
            <BackArrow />
          </Link>
        )}
        <PlacementResult
          result={submit.data}
          languageName={languageName}
          total={questions.length}
        />
      </>
    );
  }

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const answered = choices[question.id] !== undefined;

  function handleSubmit(event) {
    event.preventDefault();
    if (!answered) {
      return;
    }
    if (isLast) {
      submit.mutate();
    } else {
      setIndex(index + 1);
    }
  }

  return (
    <>
      {index > 0 ? (
        <button
          type="button"
          aria-label={t("onboarding.back")}
          onClick={() => setIndex(index - 1)}
          className={backClass}
        >
          <BackArrow />
        </button>
      ) : (
        canLeave && (
          <Link to="/perfil" aria-label={t("placement.back")} className={backClass}>
            <BackArrow />
          </Link>
        )
      )}
      <form className="flex animate-page-in flex-col gap-5" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-3">
          <h1 className="tm-title">{t("placement.title")}</h1>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-primary-strong px-3 py-1 text-xs font-extrabold tracking-wide text-on-primary uppercase">
              {languageName}
            </span>
            <p className="font-bold text-orange" aria-live="polite">
              {t("placement.progress", { current: index + 1, total: questions.length })}
            </p>
          </div>
          <span aria-hidden="true" className="flex gap-1.5">
            {questions.map((item, step) => (
              <span
                key={item.id}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ease-out ${
                  step <= index ? "bg-orange" : "bg-border"
                }`}
              />
            ))}
          </span>
        </div>
        <fieldset
          key={question.id}
          className="m-0 flex animate-page-in flex-col gap-3 border-0 p-0"
        >
          <legend className="mb-4 font-display text-[clamp(24px,6.5vw,30px)] leading-tight font-extrabold tracking-tight">
            {question.prompt}
          </legend>
          {question.options.map((option, optionIndex) => {
            const checked = choices[question.id] === optionIndex;
            return (
              <label
                key={option}
                className={`tm-press relative flex min-h-14 cursor-pointer items-center gap-4 rounded-2xl border-2 px-5 py-3 text-lg transition-colors duration-200 ease-out has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-orange ${
                  checked
                    ? "border-orange bg-surface font-bold dark:bg-tile"
                    : "border-border bg-raised font-semibold"
                }`}
              >
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={optionIndex}
                  checked={checked}
                  onChange={() => setChoices({ ...choices, [question.id]: optionIndex })}
                  // Invisible pero cubriendo toda la tarjeta: un toque en cualquier parte la elige.
                  className="absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none rounded-2xl opacity-0"
                />
                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-200 ease-out ${
                    checked ? "border-orange bg-orange text-ink" : "border-outline"
                  }`}
                >
                  {checked && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="h-4 w-4 animate-pop-in"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  )}
                </span>
                <span>{option}</span>
              </label>
            );
          })}
        </fieldset>
        {submit.error && (
          <p role="alert" className="text-danger">
            {t("common.error")}
          </p>
        )}
        <button
          type="submit"
          disabled={!answered || submit.isPending}
          className="tm-btn bg-primary-strong text-on-primary disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
        >
          {isLast ? t("placement.seeResult") : t("onboarding.next")}
        </button>
      </form>
    </>
  );
}

// Test de nivel, en una columna centrada (igual en celular y escritorio). Si ya tiene nivel, vino a
// repetir el test y puede volver al perfil; la primera vez es obligatorio.
export default function PlacementPage() {
  const { t, lang } = useI18n();
  const { data: me } = useMe();
  const placement = useQuery({
    queryKey: ["placement"],
    queryFn: () => api.get("/api/placement"),
  });
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });
  const language = catalog.data?.languages.find((item) => item.code === me?.learningLanguage);
  const languageName =
    (lang === "en" ? language?.nameEn : language?.nameEs?.toLocaleLowerCase("es")) ??
    me?.learningLanguage ??
    "";

  // En tablet y escritorio, la barra de siempre arriba; en el primer test (obligatorio) no navega.
  return (
    <>
      <TopBar locked={!me?.placementCompleted} />
      <main className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col justify-center gap-3 px-5 py-8 md:min-h-[calc(100dvh-4.5rem-1px)]">
        {placement.isPending && (
          <p role="status" className="text-text-muted">
            {t("common.loading")}
          </p>
        )}
        {placement.isError && (
          <div className="flex flex-col gap-3">
            <h1 className="tm-title">{t("common.error")}</h1>
            <button
              type="button"
              onClick={() => placement.refetch()}
              className="tm-btn border-2 border-outline"
            >
              {t("common.retry")}
            </button>
          </div>
        )}
        {placement.data && (
          <Quiz
            questions={placement.data.questions}
            languageName={languageName}
            canLeave={Boolean(me?.placementCompleted)}
          />
        )}
      </main>
    </>
  );
}
