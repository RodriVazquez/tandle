import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router";
import Avatar from "../../components/Avatar.jsx";
import { characterImage } from "../../components/characters.js";
import IntroAudioPlayer from "../../components/IntroAudioPlayer.jsx";
import SafetyMenu from "../../components/SafetyMenu.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import { cityOf } from "../discover/demoCities.js";
import { FriendInterests, FriendLanguages } from "./FriendDetails.jsx";
import FriendProfileCard from "./FriendProfileCard.jsx";
import FriendSession from "./FriendSession.jsx";

export const route = { path: "/amigos/:userId", layout: "app", guard: "placed" };

function BackArrow({ className = "h-5 w-5" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

// Historial con un amigo, sobre el fondo crema.
// Celular: arriba la flecha, su avatar, el nombre con la edad y la ciudad, y "…"; debajo dos tarjetas
// blancas, el perfil (intereses, Enseña/Aprende y presentación) y las sesiones (baja la página entera).
// Tablet y escritorio: la pantalla entra sin bajar, con dos tarjetas: a la izquierda su ficha
// (FriendProfileCard) y a la derecha "Sesiones anteriores", que se desplazan dentro de su tarjeta.
export default function FriendProfilePage() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const userId = Number(useParams().userId);
  const me = useMe().data;
  // Los datos del amigo salen de la lista de amigos (suele estar en caché si se llegó desde /amigos).
  const friends = useQuery({ queryKey: ["friends"], queryFn: () => api.get("/api/friends") });
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.get("/api/catalog") });
  const history = useQuery({
    queryKey: ["friend-history", userId],
    queryFn: () => api.get(`/api/friends/${userId}/sessions`),
  });
  const friend = friends.data?.find((item) => item.userId === userId);
  const name = friend?.displayName ?? t("history.title");
  const city = friend ? cityOf(friend, lang) : null;
  const myInterestIds = me?.interestIds ?? [];
  const onEnded = () => navigate("/amigos", { replace: true });

  // Ya no es amigo (dejaron de ser amigos, lo bloquearon o eliminó su cuenta): un aviso en lugar de
  // una ficha vacía.
  if (friends.data && !friend) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-card bg-raised p-6 shadow-soft">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">
          {t("history.notFriendTitle")}
        </h1>
        <p className="text-text-muted">{t("history.notFriendText")}</p>
        <Link to="/amigos" className="tm-btn border-2 border-outline px-5 hover:bg-surface">
          {t("history.back")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 md:-mb-6 md:grid md:h-[calc(100dvh-4.5rem-1px-3.75rem)] md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)] md:gap-x-6 md:gap-y-4 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-x-8">
      <Link
        to="/amigos"
        className="hidden min-h-11 w-fit items-center gap-2 font-bold transition-transform duration-150 ease-out hover:-translate-x-0.5 md:col-span-full md:inline-flex"
      >
        <BackArrow />
        {t("history.back")}
      </Link>

      {/* Celular: flecha, avatar, nombre con edad y ciudad, y opciones en una fila. */}
      <div className="flex items-center gap-3 md:hidden">
        <Link
          to="/amigos"
          aria-label={t("history.back")}
          className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform duration-150 ease-out active:scale-90"
        >
          <BackArrow className="h-6 w-6" />
        </Link>
        {friend && (
          <Avatar
            preset={friend.avatarPreset}
            hasPhoto={friend.hasPhoto}
            userId={friend.userId}
            label={name}
            size="md"
            decorative
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="truncate font-display text-2xl leading-tight font-extrabold tracking-tight">
            {name}
            {friend?.age != null && `, ${friend.age}`}
          </h1>
          {city && <p className="truncate text-sm font-semibold text-text-muted">{city}</p>}
        </div>
        <SafetyMenu compact userId={userId} name={name} onFriendshipEnded={onEnded} />
      </div>

      {friend && catalog.data && (
        <>
          <div className="hidden min-h-0 md:flex md:flex-col">
            <FriendProfileCard
              friend={friend}
              catalog={catalog.data}
              myInterestIds={myInterestIds}
              onFriendshipEnded={onEnded}
            />
          </div>
          {/* Celular: tarjeta blanca con el perfil (intereses, idiomas y presentación). */}
          <div className="flex flex-col gap-4 rounded-card bg-raised p-4 shadow-soft md:hidden">
            <FriendInterests friend={friend} catalog={catalog.data} myInterestIds={myInterestIds} />
            <FriendLanguages
              friend={friend}
              catalog={catalog.data}
              className="bg-surface px-4 py-3 dark:bg-tile"
            />
            {friend.introAudioMs && (
              <IntroAudioPlayer
                large
                fullWidth
                userId={userId}
                durationMs={friend.introAudioMs}
                name={name}
              />
            )}
          </div>
        </>
      )}

      {/* Tarjeta blanca con las sesiones (en tablet y escritorio se desplazan dentro de ella). */}
      <section className="flex min-w-0 flex-col gap-4 rounded-card bg-raised p-4 shadow-soft md:min-h-0 md:p-6 md:pr-3 lg:p-7 lg:pr-4">
        <h2 className="shrink-0 font-display text-2xl font-extrabold tracking-tight md:text-3xl">
          {t("history.sessions")}
        </h2>
        {history.isPending && (
          <ul role="status" aria-label={t("common.loading")} className="flex flex-col gap-3">
            {[0, 1].map((key) => (
              <li key={key} className="h-32 animate-pulse rounded-card bg-surface" />
            ))}
          </ul>
        )}
        {history.isError && (
          <div className="flex flex-col gap-3 rounded-card bg-surface p-5">
            <p role="alert" className="text-danger">
              {t("common.error")}
            </p>
            <button
              type="button"
              onClick={() => history.refetch()}
              className="tm-btn border-2 border-outline"
            >
              {t("common.retry")}
            </button>
          </div>
        )}
        {history.data?.length === 0 && (
          <p className="rounded-card bg-surface p-5 dark:bg-tile">{t("history.empty")}</p>
        )}
        {history.data?.length > 0 && (
          <ul className="flex flex-col gap-4 md:tm-scroll md:min-h-0 md:pr-3">
            {history.data.map((session) => (
              <FriendSession
                key={session.id}
                session={session}
                meId={me?.id}
                partnerName={name}
                partnerAvatar={
                  friend
                    ? friend.hasPhoto
                      ? `/api/users/${friend.userId}/avatar`
                      : characterImage(friend.avatarPreset)
                    : null
                }
                partnerIsPhoto={Boolean(friend?.hasPhoto)}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
