import { Link } from "react-router";
import Avatar from "../../components/Avatar.jsx";
import Countdown from "../../components/Countdown.jsx";
import { useI18n } from "../../i18n/index.jsx";

const DOT = {
  available: "bg-status-available",
  busy: "bg-status-busy",
  offline: "bg-status-offline",
};

// Una fila por amigo. El estado se muestra con color y también como texto.
// `pending` = invitación propia esperando respuesta; `notice` = clave i18n del último aviso.
export default function FriendRow({ friend, catalog, canInvite, pending, notice, onInvite }) {
  const { t, lang } = useI18n();
  const language = (code) => catalog?.languages.find((l) => l.code === code);
  const native = language(friend.nativeLanguage);
  const learning = language(friend.learningLanguage);
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);

  return (
    <li
      data-testid={`friend-${friend.userId}`}
      className="flex flex-col gap-3 rounded-card bg-surface p-3 shadow-card"
    >
      <div className="flex items-center gap-3">
        <Avatar
          preset={friend.avatarPreset}
          hasPhoto={friend.hasPhoto}
          userId={friend.userId}
          label={friend.displayName}
          size="sm"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <Link
            to={`/amigos/${friend.userId}`}
            className="inline-flex min-h-11 items-center truncate font-semibold underline-offset-2 hover:underline"
          >
            {friend.displayName}
          </Link>
          <p className="truncate text-sm text-text-muted">
            <span aria-hidden="true">{native?.flag}</span> {nameOf(native)}
            <span aria-hidden="true"> → </span>
            <span className="sr-only"> {t("discover.learns")} </span>
            <span aria-hidden="true">{learning?.flag}</span> {nameOf(learning)}
            {friend.level && ` · ${t(`level.${friend.level}`)}`}
          </p>
        </div>
        <span
          data-testid={`status-${friend.userId}`}
          data-status={friend.status}
          className="flex shrink-0 items-center gap-2 text-sm"
        >
          <span aria-hidden="true" className={`h-3 w-3 rounded-full ${DOT[friend.status]}`} />
          {t(`presence.${friend.status}`)}
        </span>
      </div>
      {pending ? (
        <p role="status" className="flex min-h-11 items-center gap-2 text-sm text-text-muted">
          {t("invite.waiting")} <Countdown deadline={pending.expiresAt} className="font-semibold" />
        </p>
      ) : (
        <button
          type="button"
          disabled={!canInvite}
          onClick={onInvite}
          className="min-h-11 rounded-full bg-primary-strong px-6 font-semibold text-on-primary transition-opacity duration-150 ease-out active:opacity-80 disabled:opacity-40"
        >
          {t("invite.send")}
        </button>
      )}
      {notice && (
        <p role="status" className="text-sm text-text">
          {t(notice)}
        </p>
      )}
    </li>
  );
}
