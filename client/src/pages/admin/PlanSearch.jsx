import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import UserSearch from "./UserSearch.jsx";

const PLANS = ["free", "plus"];

// Buscar cuentas por parte del email o del nombre, elegir una y asignarle plan (no hay pagos: lo
// hace un admin a mano).
export default function PlanSearch() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  // Plan elegido en el selector; se guarda recién con "Guardar plan".
  const [plan, setPlanChoice] = useState("free");
  const setPlan = useMutation({
    mutationFn: (value) => api.post(`/api/admin/users/${user.id}/plan`, { plan: value }),
    onSuccess: (updated) => {
      setUser(updated);
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });

  // Si la cuenta elegida ya no aparece (por ejemplo, la eliminaron desde el otro panel), se suelta.
  const keepIfListed = useCallback((rows) => {
    setUser((current) => (current && !rows.some((row) => row.id === current.id) ? null : current));
  }, []);

  function choose(chosen) {
    setPlan.reset();
    setUser(chosen);
    setPlanChoice(chosen.plan);
  }

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-raised p-6 md:p-7">
      <h2 className="font-display text-2xl font-extrabold tracking-tight">
        {t("admin.planTitle")}
      </h2>
      <UserSearch
        inputId="admin-plan-search"
        selectedId={user?.id}
        onResults={keepIfListed}
        renderActions={(row) => (
          <button
            type="button"
            onClick={() => choose(row)}
            className="tm-btn min-h-11 shrink-0 border-2 border-outline px-4 text-sm"
          >
            {row.id === user?.id ? t("admin.chosen") : t("admin.choose")}
          </button>
        )}
      />
      {setPlan.error && (
        <p role="alert" className="text-danger">
          {t("common.error")}
        </p>
      )}
      {user && (
        <div className="flex flex-col gap-4 border-t border-border pt-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="admin-plan" className="text-sm font-bold text-text-muted">
              {t("admin.planFor", { name: user.displayName })}
            </label>
            {/* Flecha propia (como en Idioma de la interfaz): la del navegador queda pegada al borde. */}
            <div className="relative">
              <select
                id="admin-plan"
                value={plan}
                disabled={setPlan.isPending}
                onChange={(event) => {
                  setPlan.reset();
                  setPlanChoice(event.target.value);
                }}
                className="tm-field w-full cursor-pointer appearance-none border-outline pr-12"
              >
                {PLANS.map((item) => (
                  <option key={item} value={item}>
                    {t(`admin.plans.${item}`)}
                  </option>
                ))}
              </select>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="pointer-events-none absolute top-1/2 right-4.5 h-5 w-5 -translate-y-1/2"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={setPlan.isPending}
              onClick={() => setPlan.mutate(plan)}
              className="tm-btn rounded-xl bg-primary-strong px-6 text-on-primary disabled:opacity-50"
            >
              {t("admin.savePlan")}
            </button>
            {setPlan.isSuccess && (
              <p role="status" className="font-bold">
                {t("admin.planSaved")}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
