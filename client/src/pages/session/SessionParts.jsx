import Avatar from "../../components/Avatar.jsx";
import Countdown from "../../components/Countdown.jsx";
import SafetyMenu from "../../components/SafetyMenu.jsx";
import { useI18n } from "../../i18n/index.jsx";
import PhaseProgress from "./PhaseProgress.jsx";
import VideoCallSection from "./VideoCallSection.jsx";

// Piezas de la sesión que comparten celular y escritorio.

// Fila del compañero: volver, avatar, nombre e idiomas, videollamada y opciones. Los botones son
// más chicos que el avatar. En celular la flecha de volver va sin marco.
export function PartnerBar({
  sessionId,
  catalog,
  partner,
  partnerId,
  partnerName,
  onLeave,
  callSlot,
  state,
  languageName,
  call,
  onIdeaShown,
  callChat = null,
  mobile = false,
}) {
  const { t, lang } = useI18n();
  const nameOf = (code) => {
    const info = catalog?.languages.find((item) => item.code === code);
    return (lang === "en" ? info?.nameEn : info?.nameEs) ?? code;
  };
  return (
    <div className={`flex items-center ${mobile ? "gap-3" : "gap-4"}`}>
      <button
        type="button"
        onClick={onLeave}
        aria-label={t("session.leave")}
        title={t("session.leave")}
        className={`tm-press flex shrink-0 items-center justify-center text-text ${
          mobile
            ? "-ml-2 h-11 w-11 rounded-full shadow-none"
            : "h-12 w-12 rounded-xl border-2 border-outline"
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={mobile ? "h-6 w-6" : "h-5.5 w-5.5"}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 12H5M11 6l-6 6 6 6" />
        </svg>
      </button>
      {partner && (
        <Avatar
          preset={partner.avatarPreset}
          hasPhoto={partner.hasPhoto}
          userId={partner.userId}
          label={partnerName}
          size={mobile ? "md" : "lg"}
          decorative
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <p
          className={`truncate font-display leading-tight font-extrabold tracking-tight ${
            mobile ? "text-2xl" : "text-3xl"
          }`}
        >
          {partnerName}
        </p>
        {partner && (
          <p className={`truncate font-bold text-text-muted ${mobile ? "text-sm" : "text-base"}`}>
            {nameOf(partner.nativeLanguage)} → {nameOf(partner.learningLanguage)}
          </p>
        )}
      </div>
      <VideoCallSection
        sessionId={sessionId}
        call={call}
        partner={partner}
        compact
        panelTarget={callSlot}
        fullscreen={
          mobile && state
            ? { session: state.session, languageName, partnerName, onIdeaShown, chat: callChat }
            : null
        }
      />
      <SafetyMenu compact userId={partnerId} name={partnerName} sessionId={sessionId} />
    </div>
  );
}

// Idioma de la fase actual y cuándo empezó y termina (lo usan la franja y la videollamada).
export function phaseInfo(session) {
  return {
    language: session.phase === 1 ? session.firstLanguage : session.secondLanguage,
    start: new Date(session.phase === 1 ? session.startedAt : session.phaseSwitchAt).getTime(),
    deadline: new Date(
      session.phase === 1 ? session.phaseSwitchAt : session.scheduledEndAt,
    ).getTime(),
  };
}

// Franja celeste del idioma activo con la cuenta regresiva, la frase de ayuda y la barra de avance.
// Extendida (los dos eligieron seguir), en lugar del reloj dice "Sin límite" y la barra queda llena.
// En celular es más baja: el reloj chico y la frase en una línea aparte, más chica. `helper={false}`:
// sin la frase (al lado de la videollamada en escritorio).
export function PhaseBanner({ session, languageName, isHelper, mobile = false, helper = true }) {
  const { t } = useI18n();
  const { language, start: phaseStart, deadline } = phaseInfo(session);
  return (
    <div
      data-theme="light"
      className={`flex flex-col bg-session-head text-on-session-head ${
        mobile ? "gap-2 rounded-2xl px-4 pt-3 pb-3.5" : "gap-3 rounded-card px-7 pt-4 pb-5"
      }`}
    >
      <div className="flex items-center gap-4">
        <h1
          data-testid="session-language"
          data-language={language}
          className={`font-display leading-tight font-extrabold tracking-tight ${
            mobile ? "flex-1 text-lg" : "text-3xl"
          }`}
        >
          {t("session.speakNow", { language: languageName ?? language })}
        </h1>
        {!mobile && (
          <p className="min-w-0 flex-1 truncate text-sm font-semibold">
            {isHelper ? t("session.youHelp") : t("session.youPractice")}
          </p>
        )}
        {session.extended ? (
          <p
            data-testid="session-no-limit"
            className={`shrink-0 font-display leading-none font-black tracking-tight ${
              mobile ? "text-lg" : "text-3xl"
            }`}
          >
            {t("session.noLimit")}
          </p>
        ) : (
          <p>
            <span className="sr-only">
              {session.phase === 1 ? t("session.untilSwitch") : t("session.untilEnd")}
            </span>
            <span
              data-testid="session-countdown"
              className={`font-display leading-none font-black tracking-tight ${
                mobile ? "text-lg tabular-nums" : "text-5xl tracking-tighter"
              }`}
            >
              <Countdown deadline={deadline} />
            </span>
          </p>
        )}
      </div>
      {mobile && helper && (
        <p className="-mt-1 text-xs leading-snug font-semibold">
          {isHelper ? t("session.youHelp") : t("session.youPractice")}
        </p>
      )}
      <PhaseProgress from={phaseStart} to={deadline} />
    </div>
  );
}

// Aviso de que el compañero se desconectó, con el tiempo de gracia.
export function PartnerAway({ partnerAway }) {
  const { t } = useI18n();
  if (!partnerAway) {
    return null;
  }
  return (
    <p
      data-testid="partner-disconnected"
      role="status"
      className="rounded-tile border-2 border-terracotta bg-surface p-4 text-sm font-semibold"
    >
      {t("session.partnerAway")}{" "}
      <Countdown deadline={partnerAway.graceEndsAt} className="font-semibold" />
    </p>
  );
}
