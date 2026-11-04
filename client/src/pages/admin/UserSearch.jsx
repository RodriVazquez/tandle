import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

// Buscador de cuentas del panel: trae todas las que tienen el texto en el email o en el nombre.
// Cada resultado muestra nombre, email, plan y rol, y a la derecha lo que pase `renderActions`
// (en celular, debajo). Los dos paneles que lo usan (plan y eliminar) comparten la caché
// ["admin", "users", texto]: al cambiar una cuenta se invalida y la lista se vuelve a pedir.
// `onResults` recibe cada lista nueva (por ejemplo, para soltar una cuenta elegida que ya no está).
export default function UserSearch({ inputId, renderActions, selectedId, onResults }) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const results = useQuery({
    queryKey: ["admin", "users", term],
    queryFn: () => api.get(`/api/admin/users?q=${encodeURIComponent(term)}`),
    enabled: term !== "",
  });
  const rows = results.data;
  useEffect(() => {
    if (rows) {
      onResults?.(rows);
    }
  }, [rows, onResults]);

  function submit(event) {
    event.preventDefault();
    const value = text.trim();
    if (value) {
      setTerm(value);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor={inputId} className="text-sm font-bold text-text-muted">
          {t("admin.searchLabel")}
        </label>
        <div className="flex gap-2">
          <input
            id={inputId}
            type="search"
            value={text}
            maxLength={100}
            onChange={(event) => setText(event.target.value)}
            className="tm-field min-w-0 flex-1 border-outline"
          />
          <button
            type="submit"
            disabled={results.isFetching}
            className="tm-btn shrink-0 rounded-xl bg-primary-strong px-5 text-on-primary"
          >
            {t("admin.search")}
          </button>
        </div>
      </form>
      {term && results.isPending && (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="h-24 animate-pulse rounded-tile bg-surface"
        />
      )}
      {results.isError && (
        <div className="flex flex-col gap-3">
          <p role="alert" className="text-danger">
            {t("common.error")}
          </p>
          <button
            type="button"
            onClick={() => results.refetch()}
            className="tm-btn border-2 border-outline"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {results.data?.length === 0 && <p className="text-text-muted">{t("admin.userNotFound")}</p>}
      {results.data?.length > 0 && (
        <>
          <p role="status" className="text-sm font-bold text-text-muted">
            {t("admin.resultsCount", { count: results.data.length })}
          </p>
          <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto">
            {results.data.map((user) => (
              <li
                key={user.id}
                aria-current={user.id === selectedId ? "true" : undefined}
                className={`flex flex-col gap-3 rounded-tile border-2 px-4 py-3 sm:flex-row sm:items-center ${
                  user.id === selectedId ? "border-primary bg-surface" : "border-border"
                }`}
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-bold break-words">{user.displayName}</span>
                  <span className="text-sm break-all text-text-muted">{user.email}</span>
                  <span className="text-sm text-text-muted">
                    {t(`admin.plans.${user.plan}`)}
                    {user.role === "admin" && ` · ${t("admin.roleAdmin")}`}
                    {user.status !== "active" && ` · ${t(`admin.status.${user.status}`)}`}
                  </span>
                </div>
                {renderActions(user)}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
