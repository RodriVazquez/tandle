import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import ConfirmDialog from "./ConfirmDialog.jsx";
import UserSearch from "./UserSearch.jsx";

// Panel para eliminar cuentas sin que haya un reporte: buscar, elegir y confirmar. La cuenta se
// anonimiza (como cuando la persona la borra desde Perfil). A un administrador no se lo elimina:
// en su fila no aparece el botón.
export default function DeleteAccounts() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(null);
  const [deletedName, setDeletedName] = useState(null);
  const remove = useMutation({
    mutationFn: (user) => api.del(`/api/admin/users/${user.id}`),
    onSuccess: (_data, user) => {
      setConfirming(null);
      setDeletedName(user.displayName);
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "reports"] });
    },
  });

  return (
    <section
      data-testid="admin-delete-accounts"
      className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-raised p-6 md:p-7"
    >
      <h2 className="font-display text-2xl font-extrabold tracking-tight">
        {t("admin.deleteTitle")}
      </h2>
      <p className="text-sm text-text-muted">{t("admin.deleteHint")}</p>
      <UserSearch
        inputId="admin-delete-search"
        renderActions={(user) =>
          user.role === "admin" ? null : (
            <button
              type="button"
              onClick={() => {
                remove.reset();
                setDeletedName(null);
                setConfirming(user);
              }}
              className="tm-btn min-h-11 shrink-0 bg-danger px-4 text-sm text-on-primary"
            >
              {t("admin.delete")}
            </button>
          )
        }
      />
      {deletedName && (
        <p role="status" className="font-bold">
          {t("admin.deleted", { name: deletedName })}
        </p>
      )}
      {confirming && (
        <ConfirmDialog
          title={t("admin.confirm.deleteTitle", { name: confirming.displayName })}
          body={t("admin.confirm.deleteBody")}
          confirmLabel={t("admin.delete")}
          danger
          busy={remove.isPending}
          error={remove.error ? t("common.error") : null}
          onConfirm={() => remove.mutate(confirming)}
          onCancel={() => setConfirming(null)}
        />
      )}
    </section>
  );
}
