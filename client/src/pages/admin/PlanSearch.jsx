import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

const PLANS = ["free", "plus"];

// Buscar una cuenta por email exacto y asignarle plan (no hay pagos: lo hace un admin a mano).
export default function PlanSearch() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [user, setUser] = useState(undefined);
  const search = useMutation({
    mutationFn: (value) => api.get(`/api/admin/users?email=${encodeURIComponent(value)}`),
    onSuccess: (rows) => {
      setUser(rows[0] ?? null);
      setPlanChoice(rows[0]?.plan ?? "free");
    },
  });
  // Plan elegido en el selector; se guarda recién con "Guardar plan".
  const [plan, setPlanChoice] = useState("free");
  const setPlan = useMutation({
    mutationFn: (value) => api.post(`/api/admin/users/${user.id}/plan`, { plan: value }),
    onSuccess: (updated) => setUser(updated),
  });

  function submit(event) {
    event.preventDefault();
    if (email.trim()) {
      setPlan.reset();
      search.mutate(email.trim());
    }
  }

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-raised p-6 md:p-7">
      <h2 className="font-display text-2xl font-extrabold tracking-tight">
        {t("admin.planTitle")}
      </h2>
      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor="admin-email" className="text-sm font-bold text-text-muted">
          {t("admin.email")}
        </label>
        <div className="flex gap-2">
          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="tm-field min-w-0 flex-1 border-outline"
          />
          <button
            type="submit"
            disabled={search.isPending}
            className="tm-btn rounded-xl bg-primary-strong px-5 text-on-primary"
          >
            {t("admin.search")}
          </button>
        </div>
      </form>
      {(search.error || setPlan.error) && (
        <p role="alert" className="text-danger">
          {t("common.error")}
        </p>
      )}
      {user === null && <p className="text-text-muted">{t("admin.userNotFound")}</p>}
      {user && (
        <div className="flex flex-col gap-4">
          <p className="flex flex-col rounded-tile border border-outline px-4 py-3">
            <span className="font-bold">{user.displayName}</span>
            <span className="text-sm text-text-muted">{user.email}</span>
          </p>
          <div className="flex flex-col gap-2">
            <label htmlFor="admin-plan" className="text-sm font-bold text-text-muted">
              {t("admin.plan")}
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
