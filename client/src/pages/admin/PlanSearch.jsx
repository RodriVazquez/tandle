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
    onSuccess: (rows) => setUser(rows[0] ?? null),
  });
  const setPlan = useMutation({
    mutationFn: (plan) => api.post(`/api/admin/users/${user.id}/plan`, { plan }),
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
    <section className="flex flex-col gap-3 rounded-tile bg-surface p-4">
      <h2 className="font-display text-2xl font-extrabold tracking-tight">
        {t("admin.planTitle")}
      </h2>
      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor="admin-email" className="font-semibold">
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
            className="tm-btn bg-primary-strong text-on-primary"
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
        <div className="flex flex-col gap-2">
          <p>
            <span className="font-semibold">{user.displayName}</span>{" "}
            <span className="text-sm text-text-muted">{user.email}</span>
          </p>
          <label htmlFor="admin-plan" className="font-semibold">
            {t("admin.plan")}
          </label>
          <select
            id="admin-plan"
            value={user.plan}
            disabled={setPlan.isPending}
            onChange={(event) => setPlan.mutate(event.target.value)}
            className="tm-field border-outline"
          >
            {PLANS.map((plan) => (
              <option key={plan} value={plan}>
                {t(`admin.plans.${plan}`)}
              </option>
            ))}
          </select>
          {setPlan.isSuccess && <p role="status">{t("admin.planSaved")}</p>}
        </div>
      )}
    </section>
  );
}
