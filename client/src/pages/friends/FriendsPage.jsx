import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import Chevron from "../../components/Chevron.jsx";
import { CHARACTERS } from "../../components/characters.js";
import PageHeader from "../../components/PageHeader.jsx";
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
      className="mt-1 flex min-h-11 items-center justify-between gap-3 rounded-tile bg-surface px-4.5 py-4 text-left"
    >
      <span className="font-display tm-section">{t("friends.unavailable")}</span>
      <span
        aria-hidden="true"
        className={`flex h-8.5 w-14.5 shrink-0 items-center rounded-full border-2 p-0.5 transition-colors duration-300 ease-smooth ${
          busy ? "border-terracotta bg-terracotta" : "border-outline"
        }`}
      >
        <span
          className={`h-6 w-6 rounded-full transition-transform duration-300 ease-smooth ${
            busy ? "translate-x-6 bg-cream" : "translate-x-0 bg-outline"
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
    <div className="flex flex-1 flex-col gap-3.5">
      <PageHeader title={t("nav.friends")} />
      <BusySwitch busy={busy} onToggle={toggleBusy} />
      {friends.isPending && (
        <ul role="status" aria-label={t("common.loading")} className="flex flex-col gap-2">
          {[0, 1, 2].map((key) => (
            <li key={key} className="h-24 animate-pulse rounded-tile bg-surface" />
          ))}
        </ul>
      )}
      {friends.isError && (
        <div className="flex flex-col gap-3 rounded-tile bg-surface p-5">
          <p role="alert" className="font-semibold text-danger">
            {t("common.error")}
          </p>
          <button
            type="button"
            onClick={() => friends.refetch()}
            className="tm-btn border-2 border-outline"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {friends.data?.length === 0 && (
        <div className="tm-card flex min-h-80 flex-1 flex-col bg-lilac p-6">
          <img
            src={CHARACTERS.ode}
            alt=""
            className="pointer-events-none absolute inset-x-0 top-7/20 mx-auto h-9/20 w-auto max-w-4/5 object-contain -rotate-8 tm-float-ode"
          />
          <h2 className="relative font-display text-mid font-extrabold">
            {t("friends.emptyTitle")}
          </h2>
          <p className="relative mt-2 text-lg font-semibold">{t("friends.emptyBody")}</p>
          <Link
            to="/descubrir"
            className="tm-btn relative mt-auto w-fit border-2 border-mustard-edge bg-mustard bg-clip-padding text-ink"
          >
            {t("friends.goDiscover")}
            <Chevron />
          </Link>
        </div>
      )}
      {friends.data?.length > 0 && (
        <>
          <p className="mt-2 text-sm font-bold text-text-muted">
            {t("friends.count", { count: friends.data.length })}
          </p>
          <ul className="flex flex-col border-b-2 border-border">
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
          <Link to="/descubrir" className="tm-btn mt-3.5 border-2 border-outline hover:bg-surface">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-5.5 w-5.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            {t("friends.meetMore")}
          </Link>
        </>
      )}
    </div>
  );
}
