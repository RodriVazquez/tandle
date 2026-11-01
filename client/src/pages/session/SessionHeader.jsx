import Countdown from "../../components/Countdown.jsx";
import { useI18n } from "../../i18n/index.jsx";
import PhaseProgress from "./PhaseProgress.jsx";

// Encabezado de la sesión a todo el ancho: salir, con quién, idioma activo, cuenta regresiva
// (hasta el cambio de fase o hasta el fin, desde los timestamps del servidor) y barra de avance.
// Siempre celeste con texto oscuro (data-theme="light"), también en modo oscuro. En tablet y
// escritorio es la parte de arriba de la tarjeta de la charla.
export default function SessionHeader({
  session,
  catalog,
  isHelper,
  partnerName,
  onLeave,
  actions,
}) {
  const { t, lang } = useI18n();
  const language = session.phase === 1 ? session.firstLanguage : session.secondLanguage;
  const info = catalog?.languages.find((item) => item.code === language);
  const phaseStart = new Date(
    session.phase === 1 ? session.startedAt : session.phaseSwitchAt,
  ).getTime();
  const deadline = new Date(
    session.phase === 1 ? session.phaseSwitchAt : session.scheduledEndAt,
  ).getTime();
  // En español los idiomas van en minúscula dentro de una frase ("Ahora en español").
  const languageName =
    (lang === "en" ? info?.nameEn : info?.nameEs?.toLocaleLowerCase("es")) ?? language;

  return (
    <header
      data-theme="light"
      className="-mx-5 flex flex-col gap-4.5 rounded-b-header bg-session-head px-6 pt-7.5 pb-6.5 text-on-session-head md:mx-0 md:rounded-b-card md:pt-6"
    >
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onLeave}
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 font-extrabold transition-transform duration-150 ease-out active:scale-95"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 5l-7 7 7 7" />
          </svg>
          {t("session.leave")}
        </button>
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-sm font-bold">{t("session.with", { name: partnerName })}</p>
          {actions}
        </div>
      </div>
      <div className="flex items-end justify-between gap-3">
        <h1
          data-testid="session-language"
          data-language={language}
          className="max-w-50 font-display text-mid font-extrabold md:max-w-none"
        >
          {t("session.speakNow", { language: languageName })}
        </h1>
        <p className="flex flex-col items-end">
          <span className="sr-only">
            {session.phase === 1 ? t("session.untilSwitch") : t("session.untilEnd")}
          </span>
          <span
            data-testid="session-countdown"
            className="font-display text-6xl leading-none font-black tracking-tighter"
          >
            <Countdown deadline={deadline} />
          </span>
        </p>
      </div>
      <PhaseProgress from={phaseStart} to={deadline} />
      <p className="text-sm font-semibold">
        {isHelper ? t("session.youHelp") : t("session.youPractice")}
      </p>
    </header>
  );
}
