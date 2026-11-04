import { useState } from "react";
import { characterImage } from "../../components/characters.js";
import SessionCallDesktop from "./SessionCallDesktop.jsx";
import SessionChat from "./SessionChat.jsx";
import { PartnerAway, PartnerBar, PhaseBanner } from "./SessionParts.jsx";
import SuggestionsDesktop from "./SuggestionsDesktop.jsx";
import VoiceRecorder from "./VoiceRecorder.jsx";

// Sesión en escritorio: a la izquierda una sola tarjeta con el compañero, la franja celeste del
// idioma activo y el chat; a la derecha, las sugerencias para la charla.
export default function SessionDesktop(props) {
  const {
    sessionId,
    state,
    meId,
    partner,
    languageName,
    isHelper,
    partnerAway,
    onSend,
    onVoiceSent,
  } = props;
  // Lugar dentro de la tarjeta donde se dibuja la videollamada (panel, "Llamando…" y avisos).
  const [callSlot, setCallSlot] = useState(null);
  // Con la videollamada en curso, la pantalla cambia: video grande a la izquierda y chat a la derecha.
  const inCall = props.call.status === "connecting" || props.call.status === "active";
  if (inCall) {
    return <SessionCallDesktop {...props} />;
  }
  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)_22rem] gap-6 xl:grid-cols-[minmax(0,1fr)_25rem]">
      <section className="flex min-h-0 flex-col gap-4 rounded-card border border-border bg-raised p-6 shadow-soft">
        <PartnerBar {...props} callSlot={callSlot} />
        <PhaseBanner session={state.session} languageName={languageName} isHelper={isHelper} />
        <div ref={setCallSlot} className="flex flex-col gap-3 empty:hidden" />
        <PartnerAway partnerAway={partnerAway} />
        <SessionChat
          desktop
          sessionId={sessionId}
          session={state.session}
          messages={state.messages}
          notices={props.callNotices}
          partnerName={props.partnerName}
          meId={meId}
          onSend={onSend}
          partnerAvatar={partner && !partner.hasPhoto ? characterImage(partner.avatarPreset) : null}
          languageName={languageName}
          extra={<VoiceRecorder compact sessionId={sessionId} onSent={onVoiceSent} />}
        />
      </section>
      <SuggestionsDesktop sessionId={sessionId} onSend={onSend} />
    </div>
  );
}
