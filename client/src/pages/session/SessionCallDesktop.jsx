import { tierById } from "../../call/quality.js";
import Avatar from "../../components/Avatar.jsx";
import { characterImage } from "../../components/characters.js";
import SafetyMenu from "../../components/SafetyMenu.jsx";
import { useI18n } from "../../i18n/index.jsx";
import CallControls from "./CallControls.jsx";
import CallStage from "./CallStage.jsx";
import SessionChat from "./SessionChat.jsx";
import { PartnerAway, PhaseBanner } from "./SessionParts.jsx";
import SuggestionInline from "./SuggestionInline.jsx";

// Sesión en escritorio durante la videollamada: a la izquierda el escenario oscuro grande (video o
// personaje, tu vista previa y los botones redondos); a la derecha una tarjeta con el compañero y el
// menú "…" (como antes de la llamada), la franja del idioma y el chat, con la sugerencia justo
// encima del campo. Al colgar se vuelve a la vista de siempre.
export default function SessionCallDesktop({
  call,
  sessionId,
  state,
  meId,
  catalog,
  partner,
  partnerId,
  partnerName,
  languageName,
  isHelper,
  partnerAway,
  onSend,
  callNotices,
}) {
  const { t, lang } = useI18n();
  const nameOf = (code) => {
    const info = catalog?.languages.find((item) => item.code === code);
    return (lang === "en" ? info?.nameEn : info?.nameEs) ?? code;
  };
  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)_24rem] gap-6 xl:grid-cols-[minmax(0,1fr)_29rem]">
      <section
        aria-label={t("call.panel")}
        className="tm-stage relative flex min-h-0 animate-call-in flex-col overflow-hidden rounded-card [container-type:size]"
      >
        <CallStage
          desktop
          call={call}
          partner={partner}
          info={
            <p className="flex items-center gap-3 rounded-full border whitespace-nowrap border-cream/15 bg-cream/10 px-5 py-2 font-display font-extrabold backdrop-blur-sm">
              <span>{partnerName}</span>
              <span data-testid="call-quality" className="text-cream/70">
                {tierById(call.tierId).label}
              </span>
            </p>
          }
        >
          <CallControls desktop call={call} />
        </CallStage>
      </section>
      <section className="flex min-h-0 animate-page-in flex-col gap-4 rounded-card border border-border bg-raised p-6 shadow-soft">
        <div className="flex items-center gap-3">
          {partner && (
            <Avatar
              preset={partner.avatarPreset}
              hasPhoto={partner.hasPhoto}
              userId={partner.userId}
              label={partnerName}
              size="md"
              decorative
            />
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="truncate font-display text-2xl leading-tight font-extrabold tracking-tight">
              {partnerName}
            </p>
            {partner && (
              <p className="truncate text-sm font-bold text-text-muted">
                {nameOf(partner.nativeLanguage)} → {nameOf(partner.learningLanguage)}
              </p>
            )}
          </div>
          {/* Opciones (dejar de ser amigos, bloquear, reportar), como en el chat antes de la llamada. */}
          <SafetyMenu compact userId={partnerId} name={partnerName} sessionId={sessionId} />
        </div>
        <PhaseBanner
          mobile
          helper={false}
          session={state.session}
          languageName={languageName}
          isHelper={isHelper}
        />
        <PartnerAway partnerAway={partnerAway} />
        <SessionChat
          desktop
          sessionId={sessionId}
          session={state.session}
          messages={state.messages}
          notices={callNotices}
          partnerName={partnerName}
          meId={meId}
          onSend={onSend}
          partnerAvatar={partner && !partner.hasPhoto ? characterImage(partner.avatarPreset) : null}
          languageName={languageName}
          above={(useText) => <SuggestionInline sessionId={sessionId} onUse={useText} />}
        />
      </section>
    </div>
  );
}
