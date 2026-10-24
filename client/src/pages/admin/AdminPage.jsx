import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import PlanSearch from "./PlanSearch.jsx";
import ReportDetail from "./ReportDetail.jsx";

export const route = { path: "/admin", layout: "app", guard: "admin" };

const LOCALES = { es: "es-AR", en: "en-US" };

function ReportsTable({ reports, selectedId, onSelect }) {
  const { t, lang } = useI18n();
  return (
    <div className="overflow-x-auto rounded-card bg-surface shadow-card">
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
                  className="min-h-11 rounded-full border border-border px-4 font-semibold"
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

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t("admin.title")}</h1>
      <h2 className="text-xl font-semibold">{t("admin.openReports")}</h2>
      {reports.isPending && (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="h-32 animate-pulse rounded-card bg-surface"
        />
      )}
      {reports.isError && (
        <div className="flex flex-col gap-3">
          <p className="text-danger">{t("common.error")}</p>
          <button
            type="button"
            onClick={() => reports.refetch()}
            className="min-h-11 rounded-full border border-border px-6 font-semibold"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {reports.data?.length === 0 && (
        <p className="rounded-card bg-surface p-4 text-text-muted">{t("admin.empty")}</p>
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
      <PlanSearch />
    </div>
  );
}
