import Avatar from "../../components/Avatar.jsx";
import { useI18n } from "../../i18n/index.jsx";

// Columna izquierda de la sesión en escritorio: tus amigos, con quien estás practicando marcado.
// Sólo informa (no son links): salir de la pantalla en medio de la sesión la cortaría.
export default function SessionFriends({ friends, catalog, partnerId }) {
  const { t, lang } = useI18n();
  const name = (code) => {
    const item = catalog?.languages.find((l) => l.code === code);
    return lang === "en" ? item?.nameEn : item?.nameEs;
  };
  return (
    <section className="flex flex-col gap-2 rounded-card bg-raised p-4 shadow-soft">
      <h2 className="px-2 pt-1 text-sm font-bold text-text-muted">
        {t("friends.count", { count: friends.length })}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {friends.map((friend) => {
          const current = friend.userId === partnerId;
          return (
            <li
              key={friend.userId}
              aria-current={current ? "true" : undefined}
              className={`flex items-center gap-3 rounded-tile border-l-4 p-2.5 ${
                current ? "border-accent bg-surface" : "border-transparent"
              }`}
            >
              <Avatar
                preset={friend.avatarPreset}
                hasPhoto={friend.hasPhoto}
                userId={friend.userId}
                label={friend.displayName}
                size="md"
                decorative
              />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-display text-lg font-extrabold">
                  {friend.displayName}
                </span>
                <span className="truncate text-xs font-bold text-text-muted">
                  {name(friend.nativeLanguage)} → {name(friend.learningLanguage)}
                </span>
                {friend.lastMessage && (
                  <span className="truncate text-sm">{friend.lastMessage}</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
