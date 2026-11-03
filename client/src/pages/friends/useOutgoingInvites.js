import { useState } from "react";
import { emitWithAck, useSocketEvent } from "../../lib/socket.js";

// Invitaciones propias: pendientes por amigo y el último aviso de cada uno.
export function useOutgoingInvites() {
  const [pending, setPending] = useState({});
  const [notices, setNotices] = useState({});

  // useSocketEvent llama siempre al handler más reciente: `pending` es el del render actual.
  function settle(inviteId, noticeKey) {
    const entry = Object.entries(pending).find(([, invite]) => invite.inviteId === inviteId);
    if (!entry) {
      return;
    }
    const [userId] = entry;
    setNotices((all) => ({ ...all, [userId]: noticeKey }));
    setPending((current) => {
      const { [userId]: _settled, ...rest } = current;
      return rest;
    });
  }

  useSocketEvent("invite:declined", ({ inviteId }) => settle(inviteId, "invite.declined"));
  useSocketEvent("invite:expired", ({ inviteId }) => settle(inviteId, "invite.expired"));

  async function send(userId) {
    setNotices((all) => ({ ...all, [userId]: null }));
    const ack = await emitWithAck("invite:send", { toUserId: userId });
    if (ack?.ok) {
      setPending((current) => ({
        ...current,
        [userId]: { inviteId: ack.inviteId, expiresAt: ack.expiresAt },
      }));
    } else {
      setNotices((all) => ({
        ...all,
        [userId]: `invite.errors.${ack?.error?.code ?? "INTERNAL"}`,
      }));
    }
  }

  return { pending, notices, send };
}
