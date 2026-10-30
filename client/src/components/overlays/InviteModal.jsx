import { useId, useState } from "react";
import { useNavigate } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { emitWithAck, useSocketEvent } from "../../lib/socket.js";
import { useDialogFocus } from "../../lib/useDialogFocus.js";
import Avatar from "../Avatar.jsx";
import Countdown from "../Countdown.jsx";

const pill = "tm-btn flex-1 ";

function InviteDialog({ invite, onClose }) {
  const { t } = useI18n();
  const titleId = useId();
  const [responding, setResponding] = useState(false);
  const [errorKey, setErrorKey] = useState(null);

  async function respond(accept) {
    setResponding(true);
    const ack = await emitWithAck("invite:respond", { inviteId: invite.inviteId, accept });
    setResponding(false);
    if (!accept || ack?.ok) {
      // Al aceptar, session:started lleva a la sesión; el diálogo se cierra igual.
      onClose();
      return;
    }
    setErrorKey(`invite.errors.${ack?.error?.code ?? "INTERNAL"}`);
  }

  const dialog = useDialogFocus(() => respond(false));
  const { from } = invite;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim px-4">
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={dialog.onKeyDown}
        className="flex w-full max-w-[400px] flex-col items-center gap-4 rounded-card bg-sky p-6 text-center text-ink shadow-modal"
      >
        <Avatar
          preset={from.avatarPreset}
          hasPhoto={from.hasPhoto}
          userId={from.id}
          label={from.displayName}
          size="xl"
          frame="raised"
        />
        <h2
          id={titleId}
          className="font-display text-3xl leading-none font-extrabold tracking-tight"
        >
          {t("invite.received", { name: from.displayName })}
        </h2>
        <p className="font-semibold">
          {t("invite.expiresIn")}{" "}
          <Countdown deadline={invite.expiresAt} className="font-extrabold" />
        </p>
        {errorKey && (
          <p role="alert" className="font-bold text-ink">
            {t(errorKey)}
          </p>
        )}
        <div className="flex w-full gap-3">
          <button
            type="button"
            disabled={responding}
            onClick={() => respond(false)}
            className={`${pill} border-2 border-ink text-ink`}
          >
            {t("invite.decline")}
          </button>
          <button
            type="button"
            disabled={responding}
            onClick={() => respond(true)}
            className={`${pill} bg-ink text-cream`}
          >
            {t("invite.accept")}
          </button>
        </div>
      </div>
    </div>
  );
}

// Overlay global (lo monta RealtimeRoot): la invitación llega en cualquier pantalla.
export default function InviteModal() {
  const navigate = useNavigate();
  const [invite, setInvite] = useState(null);

  useSocketEvent("invite:received", (payload) => setInvite(payload));
  useSocketEvent("invite:expired", ({ inviteId }) => {
    setInvite((current) => (current?.inviteId === inviteId ? null : current));
  });
  // Llega a los dos participantes: quien invitó también entra a la sesión desde acá.
  useSocketEvent("session:started", ({ sessionId }) => {
    setInvite(null);
    navigate(`/sesion/${sessionId}`);
  });

  if (!invite) {
    return null;
  }
  return <InviteDialog key={invite.inviteId} invite={invite} onClose={() => setInvite(null)} />;
}
