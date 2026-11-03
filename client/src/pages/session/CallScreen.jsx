import { useEffect, useRef, useState } from "react";
import { tierById } from "../../call/quality.js";
import Countdown from "../../components/Countdown.jsx";
import { useI18n } from "../../i18n/index.jsx";
import CallControls from "./CallControls.jsx";
import CallIdea from "./CallIdea.jsx";
import CallStage from "./CallStage.jsx";
import PhaseProgress from "./PhaseProgress.jsx";
import { phaseInfo } from "./SessionParts.jsx";

// Tarjeta translúcida de arriba a la izquierda: nombre y calidad; el idioma (en celeste) con el reloj;
// y la barra de avance de la fase.
function CallInfo({ call, session, languageName, partnerName }) {
  const { t } = useI18n();
  const { language, start, deadline } = phaseInfo(session);
  return (
    <div className="flex w-[min(62vw,17rem)] flex-col gap-2 rounded-3xl border border-cream/12 bg-cream/8 px-4 pt-3 pb-4 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate font-display text-2xl leading-tight font-extrabold">{partnerName}</p>
        <span
          data-testid="call-quality"
          className="shrink-0 rounded-full border border-cream/30 px-2.5 py-0.5 text-sm font-extrabold text-cream/80"
        >
          {tierById(call.tierId).label}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 font-display font-extrabold">
        <span className="truncate text-sky">
          {t("session.speakNow", { language: languageName ?? language })}
        </span>
        <span className="text-xl tabular-nums">
          <Countdown deadline={deadline} />
        </span>
      </div>
      <PhaseProgress from={start} to={deadline} track="h-1 bg-cream/15" fill="bg-sky" />
    </div>
  );
}

// Videollamada en celular, a pantalla completa (como en WhatsApp), igual en modo claro y oscuro.
// Abajo: sugerencias, cámara, micrófono y colgar. La sugerencia se cierra tocando la pantalla.
export default function CallScreen({
  call,
  sessionId,
  session,
  languageName,
  partner,
  partnerName,
  onIdeaShown,
}) {
  const { t } = useI18n();
  const [ideaOpen, setIdeaOpen] = useState(false);
  const card = useRef(null);
  const controls = useRef(null);
  const screen = useRef(null);

  // Foco dentro de la llamada al abrirse. El chat de atrás queda desactivado mientras tanto (inert):
  // ni el teclado ni los lectores de pantalla entran a lo que está tapado.
  useEffect(() => {
    screen.current?.focus();
    const behind = document.querySelector("main");
    if (!behind) {
      return undefined;
    }
    behind.inert = true;
    behind.setAttribute("aria-hidden", "true");
    return () => {
      behind.inert = false;
      behind.removeAttribute("aria-hidden");
    };
  }, []);

  // Con la sugerencia abierta, tocar cualquier lugar fuera de la tarjeta (y fuera de los botones)
  // la cierra.
  function onScreenPointer(event) {
    if (!ideaOpen) {
      return;
    }
    if (card.current?.contains(event.target) || controls.current?.contains(event.target)) {
      return;
    }
    setIdeaOpen(false);
  }

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label={t("call.panel")}
      tabIndex={-1}
      ref={screen}
      onPointerDown={onScreenPointer}
      className="tm-stage fixed inset-0 z-40 flex animate-call-in flex-col overflow-hidden outline-none"
    >
      <CallStage
        call={call}
        partner={partner}
        info={
          <CallInfo
            call={call}
            session={session}
            languageName={languageName}
            partnerName={partnerName}
          />
        }
      >
        {ideaOpen && (
          <CallIdea
            sessionId={sessionId}
            cardRef={card}
            onClose={() => setIdeaOpen(false)}
            onShown={onIdeaShown}
          />
        )}
        <CallControls
          call={call}
          ideaOpen={ideaOpen}
          onToggleIdea={() => setIdeaOpen((open) => !open)}
          controlsRef={controls}
        />
      </CallStage>
    </section>
  );
}
