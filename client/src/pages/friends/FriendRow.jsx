import { Link } from "react-router";
import Avatar from "../../components/Avatar.jsx";
import Chevron from "../../components/Chevron.jsx";
import Countdown from "../../components/Countdown.jsx";
import { useI18n } from "../../i18n/index.jsx";

const DOT = {
  available: "bg-status-available",
  busy: "bg-status-busy",
  offline: "bg-status-offline",
};

// Una fila por amigo: avatar, nombre, dirección del idioma, último mensaje (si el servidor lo manda)
// y flecha hacia su historial. Debajo, el estado (color y texto) y la invitación a practicar.
// `pending` = invitación propia esperando respuesta; `notice` = clave i18n del último aviso.
export default function FriendRow({ friend, catalog, canInvite, pending, notice, onInvite }) {
  const { t, lang } = useI18n();
  const language = (code) => catalog?.languages.find((l) => l.code === code);
  const native = language(friend.nativeLanguage);
  const learning = language(friend.learningLanguage);
  // Como en el chat: idioma que habla → idioma que aprende ("Inglés → Español").
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);

  return (
    <li
      data-testid={`friend-${friend.userId}`}
      className="flex flex-col gap-3 border-t-2 border-border py-4 md:gap-2.5 md:py-3 md:[@media(max-height:760px)]:gap-2 md:[@media(max-height:760px)]:py-2.5"
    >
      <Link
        to={`/amigos/${friend.userId}`}
        className="group flex items-center gap-3.5 rounded-tile transition-transform duration-150 ease-out active:scale-99"
      >
        <Avatar
          preset={friend.avatarPreset}
          hasPhoto={friend.hasPhoto}
          userId={friend.userId}
          label={friend.displayName}
          size="lg"
          decorative
        />
        <span className="flex min-w-0 flex-1 flex-col gap-px">
          <span className="truncate font-display text-2xl leading-tight font-extrabold tracking-tight">
            {friend.displayName}
          </span>
          {/* Idiomas en una línea y, debajo, el nivel (así nada se corta, también en celular). */}
          <span className="truncate text-sm font-bold text-text-muted">
            {nameOf(native)} → {nameOf(learning)}
          </span>
          {friend.level && (
            <span className="truncate text-sm font-bold text-text-muted">
              {t(`level.${friend.level}`)}
            </span>
          )}
          {friend.lastMessage && <span className="truncate">{friend.lastMessage}</span>}
        </span>
        <Chevron className="h-6 w-6 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1" />
      </Link>
      <div className="flex items-center justify-between gap-3 md:gap-2">
        <span
          data-testid={`status-${friend.userId}`}
          data-status={friend.status}
          className="flex shrink-0 items-center gap-2 text-sm font-semibold text-text-muted"
        >
          <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${DOT[friend.status]}`} />
          {t(`presence.${friend.status}`)}
        </span>
        {pending ? (
          <p role="status" className="flex min-h-11 items-center gap-2 text-sm text-text-muted">
            {t("invite.waiting")} <Countdown deadline={pending.expiresAt} className="font-bold" />
          </p>
        ) : (
          <button
            type="button"
            disabled={!canInvite}
            onClick={onInvite}
            className="tm-btn min-h-11 rounded-2xl bg-primary-strong px-4 text-sm whitespace-nowrap text-on-primary md:px-3"
          >
            {t("invite.send")}
          </button>
        )}
      </div>
      {notice && (
        <p role="status" className="text-sm font-semibold">
          {t(notice)}
        </p>
      )}
    </li>
  );
}
