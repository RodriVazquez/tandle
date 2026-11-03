import { useI18n } from "../../i18n/index.jsx";
import { Spark } from "./SuggestionParts.jsx";

function Icon({ children }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-7 w-7"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const CAMERA = (
  <>
    <rect x="2.5" y="6" width="13" height="12" rx="3" />
    <path d="M15.5 10.5 21.5 7v10l-6-3.5" />
  </>
);
const MIC = (
  <>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
  </>
);
const SLASH = <path d="M3 3l18 18" />;
const CHAT = (
  <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z" />
);
const HANGUP = (
  <path d="M3.5 13.5c4.7-4 12.3-4 17 0l-1.8 2.3a1 1 0 0 1-1.3.2l-2.4-1.5a1 1 0 0 1-.5-.9v-1.4a11 11 0 0 0-5 0v1.4a1 1 0 0 1-.5.9L6.6 16a1 1 0 0 1-1.3-.2l-1.8-2.3Z" />
);

// Botón de la llamada. Prendido: crema con ícono oscuro. Apagado (o la sugerencia abierta):
// translúcido con el ícono claro y tachado; el ícono cambia con un "pop". Entra subiendo, con su
// retraso (`delay`, en ms). Redondo, sólo con el ícono (el nombre va para lectores de pantalla).
function CallButton({ label, pressed, expanded, onClick, delay, children }) {
  const off = pressed === false;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      onClick={onClick}
      style={{ animationDelay: `${delay}ms` }}
      className={`tm-press flex h-13 w-13 animate-rise-in items-center justify-center rounded-full sm:h-15 sm:w-15 ${off || expanded ? "border border-cream/25 bg-cream/15 text-cream" : "bg-cream text-ink"}`}
    >
      <span key={String(off)} className="animate-pop-in">
        {children}
      </span>
    </button>
  );
}

// Fila de botones de la videollamada, redondos y sólo con íconos: sugerencias y chat (sólo celular y
// tablet; en escritorio los dos están al lado), cámara, micrófono y colgar.
export default function CallControls({
  call,
  ideaOpen,
  onToggleIdea,
  chatOpen = false,
  onToggleChat = null,
  controlsRef,
  desktop = false,
}) {
  const { t } = useI18n();
  return (
    <div ref={controlsRef} className="flex items-center justify-center gap-2 sm:gap-3 lg:gap-4">
      {!desktop && (
        <CallButton label={t("call.ideas")} expanded={ideaOpen} onClick={onToggleIdea} delay={60}>
          <Spark full className="h-7 w-7" />
        </CallButton>
      )}
      {onToggleChat && (
        <CallButton label={t("call.chat")} expanded={chatOpen} onClick={onToggleChat} delay={85}>
          <Icon>{CHAT}</Icon>
        </CallButton>
      )}
      <CallButton
        label={t("call.camera")}
        pressed={call.cameraOn}
        onClick={call.toggleCamera}
        delay={110}
      >
        <Icon>
          {CAMERA}
          {!call.cameraOn && SLASH}
        </Icon>
      </CallButton>
      <CallButton label={t("call.mic")} pressed={call.micOn} onClick={call.toggleMic} delay={160}>
        <Icon>
          {MIC}
          {!call.micOn && SLASH}
        </Icon>
      </CallButton>
      <button
        type="button"
        aria-label={t("call.hangup")}
        title={t("call.hangup")}
        onClick={call.hangup}
        style={{ animationDelay: "210ms" }}
        className="tm-press flex h-13 w-17 animate-rise-in items-center justify-center rounded-full bg-terracotta text-cream sm:h-15 sm:w-19"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-11 w-11" fill="currentColor">
          {HANGUP}
        </svg>
      </button>
    </div>
  );
}
