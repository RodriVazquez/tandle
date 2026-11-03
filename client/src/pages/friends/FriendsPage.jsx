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
import FriendsList from "./FriendsList.jsx";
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
  // La lista de amigos va en una tarjeta en todos los tamaños y muestra dos amigos completos; si hay
  // más, se desplaza dentro de la lista (FriendsList).
  return (
    <div className="flex flex-1 flex-col gap-3.5 md:-mb-6 md:grid md:flex-none md:grid-cols-[19rem_minmax(0,1fr)] md:items-stretch md:gap-6 lg:grid-cols-[20rem_minmax(0,1fr)_21rem]">
      <div className="md:col-span-full">
        <PageHeader title={t("nav.friends")} />
      </div>
      <div className="flex flex-col gap-3.5 rounded-card bg-raised p-4 shadow-soft md:gap-2.5">
        {friends.data && (
          <p className="order-first px-1 text-sm font-bold text-text-muted">
            {t("friends.count", { count: friends.data.length })}
          </p>
        )}
        <BusySwitch busy={busy} onToggle={toggleBusy} />
        {/* En pantallas bajas de escritorio la explicación pasa al título del interruptor (al pasar el
            mouse) y a lectores de pantalla, para que la lista entre sin bajar. */}
        <p className="px-1 text-sm text-text-muted md:text-xs md:[@media(max-height:760px)]:sr-only">
          {t("friends.busyHint")}
        </p>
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
            <FriendsList count={friends.data.length}>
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
            </FriendsList>
            <Link
              to="/descubrir"
              className="tm-btn border-2 border-outline hover:bg-surface md:min-h-11 md:text-base"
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
        <div className="hidden md:block md:self-stretch">
          <FriendsPickCard />
        </div>
      )}
      {friends.data && (
        <div className="hidden lg:block lg:self-stretch">
          <SuggestionsPreview />
        </div>
      )}
    </div>
  );
}
