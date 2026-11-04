import { useState } from "react";
import AchievementIcon from "../../components/AchievementIcon.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { currentWeek, FLAME } from "../../lib/week.js";
import { CloseIcon, Spark } from "../session/SuggestionParts.jsx";

// Piezas sueltas de la app para la landing, armadas igual que las reales y con los mismos tokens
// (siguen el tema claro u oscuro de la página). Son ilustraciones: sin botones de verdad.

// Tarjeta "Sugerencias para la charla" del chat (SuggestionInline), abierta con una pregunta.
export function MockSuggestion({ className = "" }) {
  const { t } = useI18n();
  return (
    <div className={`flex flex-col gap-3 rounded-card bg-surface p-5 text-text shadow-card dark:bg-tile ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-bold text-text-muted">
          <Spark className="h-4 w-4 text-orange" />
          {t("suggestion.title")}
        </p>
        <span className="text-text-muted">
          <CloseIcon />
        </span>
      </div>
      <p lang={t("landing.mock.nativeCode")} className="font-display text-2xl leading-snug font-extrabold">
        {t("landing.topics.question")}
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <span className="flex min-h-12 items-center justify-center rounded-2xl bg-orange px-3 text-base font-extrabold text-ink">
          {t("suggestion.use")}
        </span>
        <span className="flex min-h-12 flex-col items-center justify-center rounded-2xl border-2 border-mustard bg-mustard px-3 text-center text-base leading-tight font-extrabold text-ink">
          {t("suggestion.another")}
          <span className="text-xs font-semibold text-ink/70">{t("suggestion.leftMany", { count: 2 })}</span>
        </span>
      </div>
    </div>
  );
}

// La racha de la barra de arriba (StreakBadge) y su ventanita (StreakWeek), con 6 días seguidos:
// de lunes a sábado con llama y hoy (sábado) marcado. Al pasar el cursor crece un poco; la llama del
// contador titila todo el tiempo.
const STREAK = 6;

// Separación entre una llama y la siguiente en la cadena (ms).
const CHAIN_STEP = 110;

export function MockStreak({ className = "" }) {
  const { t, lang } = useI18n();
  const days = currentWeek(lang);
  // Cada vez que se toca (o se pasa el cursor por) un día, arranca una cadena: las llamas de la
  // racha saltan una tras otra y sus círculos crecen y vuelven a su tamaño, salvo el de hoy, que
  // queda más grande. `round` cambia la key de la lista para reiniciar las animaciones.
  const [round, setRound] = useState(0);
  const [playing, setPlaying] = useState(false);

  function startChain() {
    if (playing) {
      return;
    }
    setPlaying(true);
    setRound((current) => current + 1);
  }

  return (
    <div
      className={`flex flex-col items-end gap-2 transition-[scale] duration-300 ease-smooth hover:scale-105 ${className}`}
    >
      <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-raised py-2 pr-3.5 pl-2.5 font-display text-lg leading-none font-extrabold text-text shadow-card">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5.5 w-5.5 origin-bottom animate-flame-dance fill-logo-orange">
          <path d={FLAME} />
        </svg>
        {STREAK}
      </span>
      <div className="flex w-84 flex-col gap-3.5 rounded-tile border-2 border-frame-border bg-raised p-5 text-text shadow-soft">
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-xl font-extrabold tracking-tight">{t("streak.title")}</p>
          <span className="px-2.5 py-1 text-sm font-bold text-text-muted">{t("streak.close")}</span>
        </div>
        <p className="font-semibold">{t("streak.days", { count: STREAK })}</p>
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold text-text-muted">{t("streak.week")}</p>
          <ol key={round} className="grid grid-cols-7 gap-1.5">
            {days.map((day, i) => {
              const active = i < STREAK;
              const today = i === STREAK - 1;
              const animate = round > 0 && active;
              const delay = { animationDelay: `${i * CHAIN_STEP}ms` };
              return (
                // biome-ignore lint/a11y/noNoninteractiveElementInteractions: sólo decorativo (arranca la animación).
                <li
                  key={day.key}
                  onPointerEnter={startChain}
                  onClick={startChain}
                  className="flex cursor-pointer flex-col items-center gap-1"
                >
                  <span
                    style={animate ? delay : undefined}
                    className={`flex h-9 w-9 items-center justify-center rounded-full ${
                      active ? "bg-orange/25" : "bg-surface opacity-50"
                    } ${today ? "ring-2 ring-orange" : ""} ${
                      animate ? (today ? "animate-day-pop-stay" : "animate-day-pop") : ""
                    }`}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      style={animate ? delay : undefined}
                      onAnimationEnd={today ? () => setPlaying(false) : undefined}
                      className={`h-5 w-5 origin-bottom ${animate ? "animate-flame-hop" : ""} ${
                        active ? "fill-logo-orange" : "fill-border"
                      }`}
                    >
                      <path d={FLAME} />
                    </svg>
                  </span>
                  <span className={`text-xs uppercase ${today ? "font-extrabold" : "font-semibold text-text-muted"}`}>
                    {day.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <p className="text-sm font-semibold text-text-muted">{t("streak.best", { count: 12 })}</p>
      </div>
    </div>
  );
}

// Logro desbloqueado tal como se ve en el perfil (ProgressSection): el ícono sobre su cuadrado
// pastel (se mueve al pasar el cursor), el nombre y la descripción. Al pasar el cursor crece un poco.
export function MockAchievement({ className = "" }) {
  const { t } = useI18n();
  const [wiggling, setWiggling] = useState(false);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: sólo decorativo; el meneo no es una acción.
    <div
      onMouseEnter={() => setWiggling(true)}
      className={`flex items-center gap-3.5 rounded-tile border border-border bg-raised p-4 text-text shadow-card transition-[scale] duration-300 ease-smooth hover:scale-105 ${className}`}
    >
      <AchievementIcon
        achievementKey="first_session"
        locked={false}
        wiggling={wiggling}
        onWiggleEnd={() => setWiggling(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="font-display text-lg leading-tight font-extrabold tracking-tight">
          {t("landing.mock.achievementName")}
        </p>
        <p className="text-sm leading-snug text-text-muted">{t("landing.mock.achievementText")}</p>
      </div>
    </div>
  );
}
