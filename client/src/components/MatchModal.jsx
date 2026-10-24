import { useEffect, useId, useSyncExternalStore } from "react";
import { Link } from "react-router";
import { useI18n } from "../i18n/index.jsx";
import { useDialogFocus } from "../lib/useDialogFocus.js";
import Avatar from "./Avatar.jsx";

// Store mínimo a nivel de módulo: un único diálogo de match aunque <MatchModal /> esté montado en
// varios lugares (DiscoverPage y, desde el paso 22, RealtimeRoot). Sólo dibuja la instancia dueña.
const shownMatchIds = new Set();
const owners = [];
const listeners = new Set();
let current = null;
let snapshot = { current: null, ownerId: null };

function publish() {
  snapshot = { current, ownerId: owners[0] ?? null };
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return snapshot;
}

export function showMatch(matchId, user) {
  if (shownMatchIds.has(matchId) || current?.matchId === matchId) {
    return;
  }
  shownMatchIds.add(matchId);
  current = { matchId, user };
  publish();
}

function closeMatch() {
  current = null;
  publish();
}

function MatchDialog({ match }) {
  const { t } = useI18n();
  const titleId = useId();
  const dialog = useDialogFocus(closeMatch);

  const { user } = match;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-text/50 px-4">
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={dialog.onKeyDown}
        className="flex w-full max-w-[400px] flex-col items-center gap-4 rounded-card bg-surface p-6 text-center shadow-modal"
      >
        <Avatar
          preset={user.avatarPreset}
          hasPhoto={user.hasPhoto}
          userId={user.id}
          label={user.displayName}
          size="lg"
        />
        <h2 id={titleId} className="text-2xl font-bold">
          {t("match.title")}
        </h2>
        <p className="text-text-muted">{t("match.body", { name: user.displayName })}</p>
        <Link
          to="/amigos"
          onClick={closeMatch}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary-strong px-6 font-semibold text-on-primary"
        >
          {t("match.seeFriends")}
        </Link>
        <button
          type="button"
          onClick={closeMatch}
          className="min-h-11 w-full rounded-full border border-border px-6 font-semibold"
        >
          {t("match.keepDiscovering")}
        </button>
      </div>
    </div>
  );
}

export default function MatchModal() {
  const instanceId = useId();
  const state = useSyncExternalStore(subscribe, getSnapshot);

  useEffect(() => {
    owners.push(instanceId);
    publish();
    return () => {
      owners.splice(owners.indexOf(instanceId), 1);
      publish();
    };
  }, [instanceId]);

  if (!state.current || state.ownerId !== instanceId) {
    return null;
  }
  return <MatchDialog key={state.current.matchId} match={state.current} />;
}
