import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import BackLink from "../../components/BackLink.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";

export const route = { path: "/nivel", layout: "bare", guard: "onboarded" };

const pill = "tm-btn";

function Result({ result }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function goToDiscover() {
    await queryClient.invalidateQueries({ queryKey: ["me"] });
    navigate("/descubrir", { replace: true });
  }

  return (
    <div className="flex animate-page-in flex-col gap-4">
      <h1 className="tm-title">{t("placement.resultTitle")}</h1>
      <p className="text-4xl font-bold text-primary">{t(`level.${result.level}`)}</p>
      <p className="text-text-muted">{t("placement.score", { score: result.score, total: 10 })}</p>
      <button
        type="button"
        onClick={goToDiscover}
        className={`${pill} bg-primary-strong text-on-primary`}
      >
        {t("placement.goDiscover")}
      </button>
    </div>
  );
}

// Una pregunta por pantalla; las respuestas viajan juntas al final y el puntaje lo calcula el servidor.
function Quiz({ questions }) {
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
    return <Result result={submit.data} />;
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
    <form className="flex animate-page-in flex-col gap-5" onSubmit={handleSubmit}>
      <h1 className="tm-title">{t("placement.title")}</h1>
      <p className="text-sm font-semibold text-primary" aria-live="polite">
        {t("placement.progress", { current: index + 1, total: questions.length })}
      </p>
      <fieldset key={question.id} className="m-0 flex animate-page-in flex-col gap-2 border-0 p-0">
        <legend className="mb-3 text-xl font-semibold">{question.prompt}</legend>
        {question.options.map((option, optionIndex) => {
          const checked = choices[question.id] === optionIndex;
          return (
            <label
              key={option}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-input border-2 px-4 py-2 ${
                checked ? "border-primary bg-surface" : "border-border bg-surface"
              }`}
            >
              <input
                type="radio"
                name={`question-${question.id}`}
                value={optionIndex}
                checked={checked}
                onChange={() => setChoices({ ...choices, [question.id]: optionIndex })}
                className="h-5 w-5 accent-primary"
              />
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
      <div className="flex gap-3">
        {index > 0 && (
          <button
            type="button"
            onClick={() => setIndex(index - 1)}
            className={`${pill} flex-1 border-2 border-outline text-text`}
          >
            {t("onboarding.back")}
          </button>
        )}
        <button
          type="submit"
          disabled={!answered || submit.isPending}
          className={`${pill} flex-1 bg-primary-strong text-on-primary`}
        >
          {isLast ? t("placement.seeResult") : t("onboarding.next")}
        </button>
      </div>
    </form>
  );
}

export default function PlacementPage() {
  const { t } = useI18n();
  // Si ya tiene nivel, vino a repetir el test: puede volver al perfil. La primera vez es obligatorio.
  const { data: me } = useMe();
  const placement = useQuery({
    queryKey: ["placement"],
    queryFn: () => api.get("/api/placement"),
  });

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-6 px-5 py-8">
      {me?.level && <BackLink to="/perfil" label={t("placement.back")} />}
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
            className={`${pill} border border-border`}
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {placement.data && <Quiz questions={placement.data.questions} />}
    </main>
  );
}
