import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import BackLink from "../../components/BackLink.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import ContactMessages from "./ContactMessages.jsx";
import DeleteAccounts from "./DeleteAccounts.jsx";
import PlanSearch from "./PlanSearch.jsx";
import ReportDetail from "./ReportDetail.jsx";

export const route = { path: "/admin", layout: "app", guard: "admin" };

const LOCALES = { es: "es-AR", en: "en-US" };

function ReportsTable({ reports, selectedId, onSelect }) {
  const { t, lang } = useI18n();
  return (
    <div className="overflow-x-auto rounded-tile border border-border">
      <table className="w-full text-left text-sm">
        <thead className="text-text-muted">
          <tr>
            <th className="p-3 font-semibold">{t("admin.reason")}</th>
            <th className="p-3 font-semibold">{t("admin.date")}</th>
            <th className="p-3 font-semibold">{t("admin.reporter")}</th>
            <th className="p-3 font-semibold">{t("admin.reported")}</th>
            <th className="p-3">
              <span className="sr-only">{t("admin.review")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => (
            <tr
              key={report.id}
              data-testid={`admin-report-${report.id}`}
              aria-current={report.id === selectedId ? "true" : undefined}
              className="border-t border-border"
            >
              <td className="p-3">{t(`safety.reasons.${report.reason}`)}</td>
              <td className="p-3">
                {new Date(report.createdAt).toLocaleDateString(LOCALES[lang])}
              </td>
              <td className="p-3">{report.reporter.displayName}</td>
              <td className="p-3 font-semibold">{report.reported.displayName}</td>
              <td className="p-3">
                <button
                  type="button"
                  onClick={() => onSelect(report.id)}
                  className="tm-btn border-2 border-outline"
                >
                  {t("admin.review")}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminPage() {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState(null);
  const reports = useQuery({
    queryKey: ["admin", "reports"],
    queryFn: () => api.get("/api/admin/reports?status=open"),
  });

  // Tablet y escritorio: título con la ruta "Perfil › Administración". Escritorio: a la izquierda
  // los reportes abiertos (y el detalle del que se revisa) y a la derecha "Asignar plan" y
  // "Eliminar cuentas"; debajo, a todo el ancho, los mensajes de Contacto.
  // Tablet: las tres tarjetas una debajo de la otra, a todo el ancho (así entra la tabla). Celular:
  // flecha para volver a Perfil y las tarjetas apiladas.
  return (
    <div className="flex flex-col gap-5 md:gap-6">
      <div className="flex items-center gap-1 md:items-baseline md:gap-5">
        <span className="md:hidden">
          <BackLink to="/perfil" label={t("admin.back")} inline />
        </span>
        <h1 className="tm-title md:text-mid">{t("admin.title")}</h1>
        <nav
          aria-label={t("session.breadcrumb")}
          className="hidden text-sm font-bold text-text-muted md:block"
        >
          <Link to="/perfil" className="hover:text-text">
            {t("nav.profile")}
          </Link>
          <span aria-hidden="true"> › </span>
          <span className="text-text">{t("admin.title")}</span>
        </nav>
      </div>
      <div className="flex flex-col gap-5 md:gap-6 lg:grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start">
        <section className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-raised p-6 md:p-7">
          <h2 className="font-display text-2xl font-extrabold tracking-tight">
            {t("admin.openReports")}
          </h2>
          {reports.isPending && (
            <div
              role="status"
              aria-label={t("common.loading")}
              className="h-32 animate-pulse rounded-tile bg-surface"
            />
          )}
          {reports.isError && (
            <div className="flex flex-col gap-3">
              <p className="text-danger">{t("common.error")}</p>
              <button
                type="button"
                onClick={() => reports.refetch()}
                className="tm-btn border-2 border-outline"
              >
                {t("common.retry")}
              </button>
            </div>
          )}
          {reports.data?.length === 0 && (
            <p className="text-lg text-text-muted">{t("admin.empty")}</p>
          )}
          {reports.data?.length > 0 && (
            <ReportsTable reports={reports.data} selectedId={selectedId} onSelect={setSelectedId} />
          )}
          {selectedId && (
            <ReportDetail
              key={selectedId}
              reportId={selectedId}
              onResolved={() => setSelectedId(null)}
            />
          )}
        </section>
        <div className="flex min-w-0 flex-col gap-5 md:gap-6">
          <PlanSearch />
          <DeleteAccounts />
        </div>
        <ContactMessages />
      </div>
    </div>
  );
}
