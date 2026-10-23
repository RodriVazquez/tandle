import Avatar from "../../components/Avatar.jsx";
import { useI18n } from "../../i18n/index.jsx";

const DOT = {
  available: "bg-status-available",
  busy: "bg-status-busy",
  offline: "bg-status-offline",
};

// Una fila por amigo. El estado se muestra con color y también como texto.
export default function FriendRow({ friend, catalog }) {
  const { t, lang } = useI18n();
  const language = (code) => catalog?.languages.find((l) => l.code === code);
  const native = language(friend.nativeLanguage);
  const learning = language(friend.learningLanguage);
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);

  return (
    <li
      data-testid={`friend-${friend.userId}`}
      className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-card"
    >
      <Avatar
        preset={friend.avatarPreset}
        hasPhoto={friend.hasPhoto}
        userId={friend.userId}
        label={friend.displayName}
        size="sm"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate font-semibold">{friend.displayName}</p>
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
    </li>
  );
}
