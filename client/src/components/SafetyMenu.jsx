import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "../i18n/index.jsx";
import { api } from "../lib/api.js";
import { emitWithAck } from "../lib/socket.js";
import { useDialogFocus } from "../lib/useDialogFocus.js";
import ReportDialog from "./ReportDialog.jsx";

// Íconos de las opciones (los de la landing, en el color del texto). "Dejar de ser amigos" es el
// apretón de manos del logro de match (Lucide, licencia ISC) tachado.
const SLASH = "M3 3l18 18";
const ICONS = {
  unfriend: [
    "m11 17 2 2a1 1 0 1 0 3-3",
    "m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4",
    "m21 3 1 11h-2",
    "M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3",
    "M3 4h8",
  ],
  block: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M5.6 5.6l12.8 12.8"],
  report: ["M5 21V4M5 4h12l-2 4 2 4H5"],
};

function MenuIcon({ name }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name].map((d) => (
        <path key={d} d={d} />
      ))}
      {name === "unfriend" && (
        <>
          {/* La raya lleva un borde del color del menú para que se separe de las manos. */}
          <path
            d={SLASH}
            className="stroke-surface group-hover:stroke-tint group-focus-visible:stroke-tint"
            strokeWidth="5"
          />
          <path d={SLASH} />
        </>
      )}
    </svg>
  );
}

function BlockConfirm({ name, onConfirm, onCancel }) {
  const { t } = useI18n();
  const titleId = useId();
  const dialog = useDialogFocus(onCancel);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim px-4">
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={dialog.onKeyDown}
        className="flex w-full max-w-[400px] flex-col gap-4 rounded-card bg-surface p-6 shadow-modal"
      >
        <h2 id={titleId} className="tm-section">
          {t("safety.blockTitle", { name })}
        </h2>
        <p className="text-text-muted">{t("safety.blockBody")}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="tm-btn flex-1 border-2 border-outline"
          >
            {t("call.cancel")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="tm-btn flex-1 bg-danger text-on-primary"
          >
            {t("safety.block")}
          </button>
        </div>
      </div>
    </div>
  );
}

// Menú "Opciones" con dejar de ser amigos, bloquear y reportar. Si `sessionId` viene, tras
// bloquear o reportar se sale de la sesión: nadie sigue practicando con alguien que bloqueó.
// `onFriendshipEnded` corre después de un unmatch o un bloqueo (por ejemplo, para navegar).
// `compact`: el botón es un ícono "…" cuadrado (encabezado de la sesión en escritorio).
// `round`: el mismo ícono en un círculo translúcido (sobre el fondo oscuro de la videollamada).
// `up`: el menú se abre hacia arriba (cuando el botón queda abajo de todo y no hay lugar debajo).
// `onImage`: el ícono "…" en un cuadrado claro con borde oscuro, sobre la imagen de una ficha.
export default function SafetyMenu({
  userId,
  name,
  sessionId,
  onFriendshipEnded,
  compact = false,
  round = false,
  up = false,
  onImage = false,
}) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const menuId = useId();
  const [open, setOpen] = useState(false);
  // Al cerrarse, el menú se queda un momento para animar la salida y recién después se desmonta.
  const [closing, setClosing] = useState(false);
  const [dialog, setDialog] = useState(null); // "block" | "report"
  const [error, setError] = useState(false);

  function closeMenu() {
    if (open) {
      setClosing(true);
    }
    setOpen(false);
  }

  function toggleMenu() {
    if (open) {
      closeMenu();
      return;
    }
    setClosing(false);
    setOpen(true);
  }

  async function leaveSession() {
    if (sessionId) {
      await emitWithAck("session:leave", { sessionId });
    }
  }

  async function run(action) {
    setError(false);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: ["friends"] });
      return true;
    } catch {
      setError(true);
      return false;
    }
  }

  async function unfriend() {
    closeMenu();
    if (await run(() => api.del(`/api/friends/${userId}`))) {
      onFriendshipEnded?.();
    }
  }

  async function block() {
    setDialog(null);
    if (await run(() => api.post(`/api/blocks/${userId}`))) {
      await leaveSession();
      onFriendshipEnded?.();
    }
  }

  function choose(next) {
    closeMenu();
    setDialog(next);
  }

  const item =
    "group flex min-h-11 w-full items-center gap-3 px-4 text-left hover:bg-tint focus-visible:bg-tint";

  // El menú se cierra al tocar o hacer clic fuera de él (y con Escape).
  const root = useRef(null);
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    // Acá el menú está abierto: cerrar es animar la salida y desmontarlo al terminar.
    const close = () => {
      setClosing(true);
      setOpen(false);
    };
    const onPointer = (event) => {
      if (!root.current?.contains(event.target)) {
        close();
      }
    };
    const onKey = (event) => event.key === "Escape" && close();
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={toggleMenu}
        onKeyDown={(event) => event.key === "Escape" && closeMenu()}
        aria-label={compact || round || onImage ? t("safety.options") : undefined}
        title={compact || round || onImage ? t("safety.options") : undefined}
        className={
          onImage
            ? "tm-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-cream/85 text-ink backdrop-blur-sm"
            : round
              ? "tm-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-cream/15 bg-cream/10 text-cream backdrop-blur-sm"
              : compact
                ? "tm-press flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-outline text-text"
                : "tm-btn border-2 border-outline"
        }
      >
        {compact || round || onImage ? (
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5.5 w-5.5" fill="currentColor">
            <circle cx="5.5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="18.5" cy="12" r="2" />
          </svg>
        ) : (
          t("safety.options")
        )}
      </button>
      {(open || closing) && (
        <div
          id={menuId}
          role="menu"
          inert={!open}
          onAnimationEnd={(event) => {
            if (event.animationName === "menu-out") {
              setClosing(false);
            }
          }}
          onKeyDown={(event) => event.key === "Escape" && closeMenu()}
          className={`absolute right-0 z-40 w-56 overflow-hidden ${up ? "bottom-full mb-2 origin-bottom-right" : "mt-2 origin-top-right"} ${open ? "animate-menu-in" : "animate-menu-out"} rounded-card border border-border bg-surface py-1 text-text shadow-modal`}
        >
          <button type="button" role="menuitem" onClick={unfriend} className={item}>
            <MenuIcon name="unfriend" />
            {t("safety.unfriend")}
          </button>
          <button type="button" role="menuitem" onClick={() => choose("block")} className={item}>
            <MenuIcon name="block" />
            {t("safety.block")}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => choose("report")}
            className={`${item} text-danger`}
          >
            <MenuIcon name="report" />
            {t("safety.report")}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {t("common.error")}
        </p>
      )}
      {dialog === "block" && (
        <BlockConfirm name={name} onConfirm={block} onCancel={() => setDialog(null)} />
      )}
      {dialog === "report" && (
        <ReportDialog
          userId={userId}
          name={name}
          onReported={async () => {
            await queryClient.invalidateQueries({ queryKey: ["friends"] });
            await leaveSession();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
