import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import PageHeader from "../../components/PageHeader.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import { emitWithAck, useSocketConnected, useSocketEvent } from "../../lib/socket.js";
import BusySwitch from "./BusySwitch.jsx";
import FriendRow from "./FriendRow.jsx";
import FriendsEmptyCard from "./FriendsEmptyCard.jsx";
import FriendsPickCard from "./FriendsPickCard.jsx";
import SuggestionsPreview from "./SuggestionsPreview.jsx";
import { useOutgoingInvites } from "./useOutgoingInvites.js";

export const route = { path: "/amigos", layout: "app", guard: "onboarded" };

const FRIENDS_KEY = ["friends"];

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

  const empty = friends.data?.length === 0;

  // Celular: una columna (disponibilidad, lista o tarjeta vacía). Tablet: la lista a la izquierda y
  // al centro la tarjeta vacía o "Elige con quién practicar". Escritorio: además, las sugerencias.
  // En tablet y escritorio todo entra en la ventana: si la lista es larga, baja dentro de su columna.
  return (
    <div className="flex flex-1 flex-col gap-3.5 md:grid md:flex-none md:grid-cols-[19rem_minmax(0,1fr)] md:items-start md:gap-6 lg:grid-cols-[20rem_minmax(0,1fr)_21rem]">
      <div className="md:col-span-full">
        <PageHeader title={t("nav.friends")} />
      </div>
      <div className="flex flex-col gap-3.5 md:max-h-[calc(100dvh-16rem)] md:overflow-y-auto md:rounded-card md:bg-raised md:p-4 md:shadow-soft">
        {friends.data && (
          <p
            className={`text-sm font-bold text-text-muted md:order-first md:mt-0 md:px-1 ${
              empty ? "hidden md:block" : "mt-2"
            }`}
          >
            {t("friends.count", { count: friends.data.length })}
          </p>
        )}
        <BusySwitch busy={busy} onToggle={toggleBusy} />
        <p className="hidden px-1 text-sm text-text-muted md:block">{t("friends.busyHint")}</p>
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
        {friends.data?.length > 0 && (
          <>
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
            <Link
              to="/descubrir"
              className="tm-btn mt-3.5 border-2 border-outline hover:bg-surface md:mt-0"
            >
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
      {empty && <FriendsEmptyCard />}
      {friends.data?.length > 0 && (
        <div className="hidden md:block">
          <FriendsPickCard />
        </div>
      )}
      {friends.data && (
        <div className="hidden lg:block">
          <SuggestionsPreview />
        </div>
      )}
    </div>
  );
}
