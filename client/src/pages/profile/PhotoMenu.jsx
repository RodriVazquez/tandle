import { useEffect, useId, useRef, useState } from "react";
import { usePhoto } from "../../components/usePhoto.js";
import { useI18n } from "../../i18n/index.jsx";

const item =
  "flex min-h-11 w-full items-center gap-3 px-4 text-left hover:bg-tint focus-visible:bg-tint disabled:opacity-60";

// Botón redondo con un lápiz, arriba a la derecha de la tarjeta del perfil: abre un menú para editar
// el perfil, subir o cambiar la foto y, si hay una, quitarla (vuelve a verse el personaje). El menú
// se abre hacia la izquierda, dentro de la tarjeta. Se cierra al elegir, con Escape o tocando fuera.
export default function PhotoMenu({ hasPhoto, onEdit }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const file = useRef(null);
  const menuId = useId();
  const photo = usePhoto();

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const onPointer = (event) => !root.current?.contains(event.target) && setOpen(false);
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function handleFile(event) {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (chosen) {
      photo.upload(chosen);
    }
  }

  return (
    <div ref={root} className="absolute top-3 right-3 z-20">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t("profile.editMenu")}
        title={t("profile.editMenu")}
        disabled={photo.pending}
        onClick={() => setOpen((value) => !value)}
        className="tm-press flex h-11 w-11 items-center justify-center rounded-full border-2 border-outline bg-raised text-text shadow-soft"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
          <path d="m13.5 6.5 4 4" />
        </svg>
      </button>
      <input
        ref={file}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-label={t("onboarding.avatar.upload")}
        onChange={handleFile}
      />
      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute top-full right-0 z-40 mt-2 w-52 origin-top-right animate-menu-in overflow-hidden rounded-card border border-border bg-raised py-1 text-text shadow-modal"
        >
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
          >
            {t("profile.edit")}
          </button>
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              setOpen(false);
              file.current?.click();
            }}
          >
            {t(hasPhoto ? "onboarding.avatar.change" : "onboarding.avatar.upload")}
          </button>
          {hasPhoto && (
            <button
              type="button"
              role="menuitem"
              className={`${item} text-danger`}
              onClick={() => {
                setOpen(false);
                photo.remove();
              }}
            >
              {t("onboarding.avatar.remove")}
            </button>
          )}
        </div>
      )}
      {photo.errorKey && (
        <p
          role="alert"
          className="absolute top-full right-0 mt-2 w-52 rounded-tile bg-surface p-2 text-sm font-semibold text-danger shadow-soft"
        >
          {t(photo.errorKey)}
        </p>
      )}
    </div>
  );
}
