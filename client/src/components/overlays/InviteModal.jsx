import { useId, useState } from "react";
import { useNavigate } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { emitWithAck, useSocketEvent } from "../../lib/socket.js";
import { useDialogFocus } from "../../lib/useDialogFocus.js";
import Avatar from "../Avatar.jsx";
import Countdown from "../Countdown.jsx";

const pill =
  "min-h-11 flex-1 rounded-full px-6 font-semibold transition-opacity duration-150 ease-out active:opacity-80 disabled:opacity-50";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-text/50 px-4">
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={dialog.onKeyDown}
        className="flex w-full max-w-[400px] flex-col items-center gap-4 rounded-card bg-surface p-6 text-center shadow-modal"
      >
        <Avatar
          preset={from.avatarPreset}
          hasPhoto={from.hasPhoto}
          userId={from.id}
          label={from.displayName}
          size="lg"
        />
        <h2 id={titleId} className="text-xl font-bold">
          {t("invite.received", { name: from.displayName })}
        </h2>
        <p className="text-text-muted">
          {t("invite.expiresIn")}{" "}
          <Countdown deadline={invite.expiresAt} className="font-semibold" />
        </p>
        {errorKey && (
          <p role="alert" className="text-danger">
            {t(errorKey)}
          </p>
        )}
        <div className="flex w-full gap-3">
          <button
            type="button"
            disabled={responding}
            onClick={() => respond(false)}
            className={`${pill} border border-border text-text`}
          >
            {t("invite.decline")}
          </button>
          <button
            type="button"
            disabled={responding}
            onClick={() => respond(true)}
            className={`${pill} bg-primary-strong text-on-primary`}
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
