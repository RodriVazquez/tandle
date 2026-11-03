import { Link } from "react-router";
import Chevron from "../../components/Chevron.jsx";
import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";
import TutorChat from "./TutorChat.jsx";

function ClockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5.5 w-5.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

// Puntos de las sesiones del día (llenos = las que quedan) y el texto "2 de 2".
function Remaining({ status, big }) {
  const { t } = useI18n();
  return (
    <>
      <p data-testid="tutor-remaining" className="sr-only">
        {t("tutor.today", { remaining: status.remainingToday, limit: status.dailyLimit })}
      </p>
      <p
        aria-hidden="true"
        className={`flex items-center gap-2.5 font-bold ${big ? "text-2xl" : "text-lg"}`}
      >
        {Array.from({ length: status.dailyLimit }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: un punto por sesión del día.
            key={i}
            className={`rounded-full border-2 border-ink ${big ? "h-5 w-5" : "h-3.5 w-3.5"} ${
              i < status.remainingToday ? "bg-ink" : ""
            }`}
          />
        ))}
        <span className="ml-1.5">
          {t("tutor.remainingOf", { remaining: status.remainingToday, limit: status.dailyLimit })}
        </span>
      </p>
    </>
  );
}

// Tutor IA en escritorio. Sin sesión: la tarjeta celeste grande con "Sesiones de hoy", los puntos y
// "Empezar", y Eden a la derecha. Con sesión: la tarjeta se achica a una franja arriba (con
// "Terminar") y debajo queda el chat. A la derecha, "Cómo funciona" y, si hay un aviso (tutor no
// disponible, sesión terminada, volver mañana), una caja punteada con el aviso.
export default function TutorDesktop({
  status,
  active,
  busy,
  resetAt,
  resetLabel,
  errorKey,
  messages,
  typing,
  onStart,
  onEnd,
  onSend,
}) {
  const { t } = useI18n();
  let notice = null;
  if (errorKey) {
    notice = <p role="alert">{t(errorKey)}</p>;
  } else if (!active && resetAt) {
    notice = <p data-testid="tutor-come-back">{t("tutor.comeBack", { time: resetLabel })}</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-baseline gap-5">
        <h1 className="tm-title md:text-mid">{t("tutor.title")}</h1>
        <nav aria-label={t("session.breadcrumb")} className="text-sm font-bold text-text-muted">
          <Link to="/practicar" className="hover:text-text">
            {t("nav.practice")}
          </Link>
          <span aria-hidden="true"> › </span>
          <span className="text-text">{t("tutor.title")}</span>
        </nav>
      </div>
      <div className="grid h-[calc(100dvh-14.5rem)] min-h-96 grid-cols-[minmax(0,1fr)_22rem] gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-h-0 flex-col gap-5">
          <section
            className={`tm-card shrink-0 bg-sky [overflow:clip] transition-[height] duration-300 ease-smooth ${
              active ? "h-36" : "h-full"
            }`}
          >
            <img
              src={CHARACTERS.eden}
              alt=""
              className={`pointer-events-none absolute -rotate-6 ${
                active ? "right-6 -bottom-24 w-44" : "right-[4%] -bottom-[18%] w-[min(46%,30rem)]"
              }`}
            />
            {active ? (
              <div className="relative flex h-full items-center gap-8 px-10">
                <div className="flex flex-col gap-2">
                  <h2 className="font-display text-4xl leading-none font-extrabold tracking-tighter">
                    {t("tutor.sessionsToday")}
                  </h2>
                  <Remaining status={status} />
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onEnd}
                  className="tm-btn border-2 border-ink px-7 text-ink hover:bg-ink hover:text-cream"
                >
                  {t("tutor.end")}
                </button>
              </div>
            ) : (
              <div className="relative flex h-full flex-col items-start p-12 short:p-8">
                <h2 className="max-w-[55%] font-display text-[clamp(64px,min(7.5vw,14dvh),132px)] leading-[0.92] font-extrabold tracking-tighter">
                  {t("tutor.sessionsToday")}
                </h2>
                <div className="mt-6">
                  <Remaining status={status} big />
                </div>
                <div className="mt-auto">
                  {resetAt ? null : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onStart}
                      className="tm-btn bg-ink px-9 text-xl text-cream"
                    >
                      {t("tutor.start")}
                      <Chevron />
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
          <div
            className={
              active
                ? "flex min-h-0 flex-1 flex-col rounded-card border border-border bg-raised p-5 shadow-soft"
                : "sr-only"
            }
          >
            <TutorChat
              fill
              messages={messages}
              typing={typing}
              disabled={!active || typing}
              showInput={Boolean(active)}
              onSend={onSend}
            />
          </div>
        </div>
        <aside className="flex flex-col gap-5">
          <section className="flex flex-col gap-3 rounded-card border border-border bg-raised p-7 shadow-soft">
            <h2 className="font-display text-2xl font-extrabold">{t("tutor.howTitle")}</h2>
            <p className="text-lg leading-snug text-text-muted">{t("tutor.intro")}</p>
          </section>
          {notice && (
            <div className="flex items-center gap-3 rounded-card border-2 border-dashed border-outline/60 px-6 py-5 text-lg font-bold">
              <ClockIcon />
              {notice}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
