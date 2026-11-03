import { useEffect } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { useDialogFocus } from "../../lib/useDialogFocus.js";
import ProfileEditor from "./ProfileEditor.jsx";

// Editar perfil en escritorio: el mismo formulario en tres columnas, en una ventana centrada sobre la
// página. El audio de presentación va dentro, debajo de los avatares. Se cierra con Cancelar, Escape o tocando afuera.
export default function ProfileEditDialog({ user, catalog, onClose }) {
  const { t } = useI18n();
  const dialog = useDialogFocus(onClose);
  // Abre siempre arriba, con el cursor en "Nombre visible" (useDialogFocus llevaría el foco al primer
  // botón, que es un interés, y la ventana arrancaría a mitad del formulario).
  useEffect(() => {
    const name = dialog.ref.current?.querySelector("#profile-name");
    name?.focus({ preventScroll: true });
    const body = dialog.ref.current?.querySelector("form > div");
    if (body) {
      body.scrollTop = 0;
    }
  }, [dialog.ref]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 short:p-3">
      <button
        type="button"
        tabIndex={-1}
        aria-label={t("profile.cancel")}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-scrim"
      />
      <div
        ref={dialog.ref}
        role="dialog"
        aria-modal="true"
        aria-label={t("profile.edit")}
        onKeyDown={dialog.onKeyDown}
        className="relative w-full max-w-5xl rounded-card shadow-modal"
      >
        <ProfileEditor user={user} catalog={catalog} onDone={onClose} wide />
      </div>
    </div>
  );
}
