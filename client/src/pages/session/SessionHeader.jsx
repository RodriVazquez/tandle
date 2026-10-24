import Countdown from "../../components/Countdown.jsx";
import { useI18n } from "../../i18n/index.jsx";

// Banner del idioma activo y cuenta regresiva (hasta el cambio de fase o hasta el fin),
// calculada desde los timestamps del servidor.
export default function SessionHeader({ session, catalog, isHelper, onLeave, actions }) {
  const { t, lang } = useI18n();
  const language = session.phase === 1 ? session.firstLanguage : session.secondLanguage;
  const info = catalog?.languages.find((item) => item.code === language);
  const deadline = new Date(
    session.phase === 1 ? session.phaseSwitchAt : session.scheduledEndAt,
  ).getTime();

  return (
    <header className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold">{t("session.title")}</h1>
        <div className="flex items-center gap-2">
          {actions}
          <button
            type="button"
            onClick={onLeave}
            className="min-h-11 rounded-full border border-danger px-5 font-semibold text-danger"
          >
            {t("session.leave")}
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <p
          data-testid="session-language"
          data-language={language}
          className="flex items-center gap-2 text-lg font-semibold"
        >
          <span aria-hidden="true">{info?.flag}</span>
          {t("session.speakNow", {
            language: (lang === "en" ? info?.nameEn : info?.nameEs) ?? language,
          })}
        </p>
        <p className="flex flex-col items-end text-sm text-text-muted">
          <span>{session.phase === 1 ? t("session.untilSwitch") : t("session.untilEnd")}</span>
          <span
            data-testid="session-countdown"
            className="text-xl font-bold text-text tabular-nums"
          >
            <Countdown deadline={deadline} />
          </span>
        </p>
      </div>
      <p className="text-sm text-text-muted">
        {isHelper ? t("session.youHelp") : t("session.youPractice")}
      </p>
    </header>
  );
}
