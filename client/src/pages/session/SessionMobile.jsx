import { useState } from "react";
import { characterImage } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";
import SessionChat from "./SessionChat.jsx";
import { PartnerAway, PartnerBar, PhaseBanner } from "./SessionParts.jsx";
import SuggestionInline from "./SuggestionInline.jsx";
import { Spark } from "./SuggestionParts.jsx";
import VoiceRecorder from "./VoiceRecorder.jsx";

// Sesión en celular (y tablet), sobre fondo blanco en modo claro: arriba el compañero y la franja del idioma; el chat ocupa el resto,
// con la sugerencia justo encima del campo para escribir (la abre la estrellita fija al lado).
export default function SessionMobile(props) {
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
  const { t } = useI18n();
  const [callSlot, setCallSlot] = useState(null);
  // Tarjeta de sugerencias: la abre y la cierra la estrellita fija al lado del campo.
  const [ideaOpen, setIdeaOpen] = useState(false);
  const partnerAvatar = partner && !partner.hasPhoto ? characterImage(partner.avatarPreset) : null;
  // El mismo chat, dentro de la videollamada a pantalla completa (lo abre su botón de chat). Sin
  // sugerencias: en la llamada tienen su propio botón.
  const callChat = (
    <SessionChat
      desktop
      scrollbar={false}
      inputId="call-message"
      sessionId={sessionId}
      session={state.session}
      messages={state.messages}
      notices={props.callNotices}
      partnerName={props.partnerName}
      meId={meId}
      onSend={onSend}
      partnerAvatar={partnerAvatar}
      languageName={languageName}
      swap
      extra={<VoiceRecorder compact small sessionId={sessionId} onSent={onVoiceSent} />}
    />
  );
  return (
    <main className="mx-auto flex h-dvh w-full max-w-2xl flex-col bg-raised text-text dark:bg-bg">
      <div className="border-b border-border px-4 pt-4 pb-3">
        <PartnerBar {...props} mobile callSlot={callSlot} callChat={callChat} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pt-3 pb-4">
        <PhaseBanner
          mobile
          session={state.session}
          languageName={languageName}
          isHelper={isHelper}
        />
        <div ref={setCallSlot} className="flex flex-col gap-3 empty:hidden" />
        <PartnerAway partnerAway={partnerAway} />
        <SessionChat
          desktop
          scrollbar={false}
          sessionId={sessionId}
          session={state.session}
          messages={state.messages}
          notices={props.callNotices}
          partnerName={props.partnerName}
          meId={meId}
          onSend={onSend}
          partnerAvatar={partnerAvatar}
          languageName={languageName}
          swap
          extra={<VoiceRecorder compact small sessionId={sessionId} onSent={onVoiceSent} />}
          tool={
            <button
              type="button"
              aria-label={t("suggestion.title")}
              title={t("suggestion.title")}
              aria-expanded={ideaOpen}
              onClick={() => setIdeaOpen((open) => !open)}
              className={`tm-press flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 ${
                ideaOpen ? "border-text bg-text text-bg" : "border-outline text-text"
              }`}
            >
              <Spark full key={String(ideaOpen)} className="h-6 w-6 animate-pop-in" />
            </button>
          }
          above={(useText) => (
            <SuggestionInline
              sessionId={sessionId}
              onUse={useText}
              open={ideaOpen}
              onOpenChange={setIdeaOpen}
            />
          )}
        />
      </div>
    </main>
  );
}
