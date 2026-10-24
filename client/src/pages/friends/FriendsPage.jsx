import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { emitWithAck, useSocketConnected, useSocketEvent } from "../../lib/socket.js";
import FriendRow from "./FriendRow.jsx";

export const route = { path: "/amigos", layout: "app", guard: "onboarded" };

const FRIENDS_KEY = ["friends"];

function BusySwitch({ busy, onToggle }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={busy}
      onClick={onToggle}
      className="flex min-h-11 items-center justify-between gap-3 rounded-card bg-surface px-4 py-2 shadow-card"
    >
      <span className="font-semibold">{t("friends.unavailable")}</span>
      <span
        aria-hidden="true"
        className={`relative h-7 w-12 rounded-full transition-colors duration-150 ease-out ${
          busy ? "bg-status-busy" : "bg-border"
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-surface transition-transform duration-150 ease-out ${
            busy ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </span>
    </button>
  );
}

// Invitaciones propias: pendientes por amigo y el último aviso de cada uno.
function useOutgoingInvites() {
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

export default function FriendsPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const connected = useSocketConnected();
  const [busy, setBusy] = useState(false);
  const outgoing = useOutgoingInvites();
  const friends = useQuery({ queryKey: FRIENDS_KEY, queryFn: () => api.get("/api/friends") });
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });

  // La lista llega con el estado de cada amigo; los cambios posteriores llegan por socket.
  useSocketEvent("presence:update", ({ userId, status }) => {
    queryClient.setQueryData(FRIENDS_KEY, (list) =>
      list?.map((friend) => (friend.userId === userId ? { ...friend, status } : friend)),
    );
  });
  useSocketEvent("presence:snapshot", ({ statuses }) => {
    queryClient.setQueryData(FRIENDS_KEY, (list) =>
      list?.map((friend) => ({ ...friend, status: statuses[friend.userId] ?? friend.status })),
    );
  });

  async function toggleBusy() {
    const next = !busy;
    setBusy(next);
    const ack = await emitWithAck("presence:set-busy", { busy: next });
    if (!ack?.ok) {
      setBusy(!next);
    }
  }

  // Invitar sólo si los dos están disponibles: yo conectado y sin "No disponible", y el amigo en verde.
  const selfAvailable = connected && !busy;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t("nav.friends")}</h1>
      <BusySwitch busy={busy} onToggle={toggleBusy} />
      {friends.isPending && (
        <ul role="status" aria-label={t("common.loading")} className="flex flex-col gap-2">
          {[0, 1, 2].map((key) => (
            <li key={key} className="h-16 animate-pulse rounded-card bg-surface" />
          ))}
        </ul>
      )}
      {friends.isError && (
        <div className="flex flex-col gap-3 rounded-card bg-surface p-5">
          <p role="alert" className="text-danger">
            {t("common.error")}
          </p>
          <button
            type="button"
            onClick={() => friends.refetch()}
            className="min-h-11 rounded-full border border-border px-6 font-semibold"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {friends.data?.length === 0 && (
        <div className="flex flex-col gap-3 rounded-card bg-surface p-5">
          <p>{t("friends.empty")}</p>
          <Link
            to="/descubrir"
            className="inline-flex min-h-11 items-center text-primary underline"
          >
            {t("friends.goDiscover")}
          </Link>
        </div>
      )}
      {friends.data?.length > 0 && (
        <ul className="flex flex-col gap-2">
          {friends.data.map((friend) => (
            <FriendRow
              key={friend.userId}
              friend={friend}
              catalog={catalog.data}
              canInvite={selfAvailable && friend.status === "available"}
              pending={outgoing.pending[friend.userId]}
              notice={outgoing.notices[friend.userId]}
              onInvite={() => outgoing.send(friend.userId)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
