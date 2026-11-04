import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import IntroAudioPlayer from "../../components/IntroAudioPlayer.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api, useMe } from "../../lib/api.js";
import ConfirmDialog from "./ConfirmDialog.jsx";

const LOCALES = { es: "es-AR", en: "en-US" };

function Message({ message, reportedId }) {
  const { t, lang } = useI18n();
  const time = new Date(message.createdAt).toLocaleString(LOCALES[lang], {
    dateStyle: "short",
    timeStyle: "short",
  });
  return (
    <li className="flex flex-col rounded-input border border-border p-2 text-sm">
      <span className="text-text-muted">
        <span className={message.senderId === reportedId ? "font-semibold text-text" : undefined}>
          {message.senderName}
        </span>{" "}
        · {time}
      </span>
      <span>{message.kind === "voice" ? t("admin.voiceMessage") : message.body}</span>
    </li>
  );
}

// Detalle de un reporte: perfil del reportado, últimos mensajes del par y las tres acciones
// (restaurar, suspender o eliminar la cuenta). A un administrador reportado no se lo elimina, y si
// el reporte es contra quien revisa, sólo puede restaurar (no se suspende a sí mismo).
export default function ReportDetail({ reportId, onResolved }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const me = useMe();
  const [confirming, setConfirming] = useState(null);
  const detail = useQuery({
    queryKey: ["admin", "report", reportId],
    queryFn: () => api.get(`/api/admin/reports/${reportId}`),
  });
  const act = useMutation({
    mutationFn: (action) => api.post(`/api/admin/reports/${reportId}/actions`, { action }),
    onSuccess: () => {
      setConfirming(null);
      queryClient.invalidateQueries({ queryKey: ["admin", "reports"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      onResolved();
    },
  });

  if (detail.isPending) {
    return (
      <div
        role="status"
        aria-label={t("common.loading")}
        className="h-40 animate-pulse rounded-card bg-surface"
      />
    );
  }
  if (detail.isError) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-danger">{t("common.error")}</p>
        <button
          type="button"
          onClick={() => detail.refetch()}
          className="tm-btn border-2 border-outline"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  const { report, reportedUser, messages, hadVideoCall } = detail.data;
  return (
    <section
      data-testid="admin-report-detail"
      className="flex flex-col gap-3 rounded-tile bg-surface p-4"
    >
      <h2 className="font-display text-2xl font-extrabold tracking-tight">
        {reportedUser.displayName}
      </h2>
      <p className="text-sm text-text-muted">
        {reportedUser.email} · {t(`admin.status.${reportedUser.status}`)}
      </p>
      {reportedUser.bio && <p>{reportedUser.bio}</p>}
      {reportedUser.introAudioMs && (
        <IntroAudioPlayer
          userId={reportedUser.id}
          durationMs={reportedUser.introAudioMs}
          name={reportedUser.displayName}
        />
      )}
      <p>
        <span className="text-text-muted">{t("admin.reason")}: </span>
        {t(`safety.reasons.${report.reason}`)}
      </p>
      {report.details && <p className="italic">“{report.details}”</p>}
      <p className="text-sm">{hadVideoCall ? t("admin.hadVideoCall") : t("admin.noVideoCall")}</p>
      <h3 className="font-semibold">{t("admin.messages")}</h3>
      {messages.length === 0 ? (
        <p className="text-sm text-text-muted">{t("admin.noMessages")}</p>
      ) : (
        <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
          {messages.map((message) => (
            <Message key={message.id} message={message} reportedId={reportedUser.id} />
          ))}
        </ul>
      )}
      {act.error && (
        <p role="alert" className="text-danger">
          {t("common.error")}
        </p>
      )}
      {/* Celular: una debajo de la otra; desde sm, las tres en fila. */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => setConfirming("restore")}
          className="tm-btn flex-1 border-2 border-outline px-3"
        >
          {t("admin.restore")}
        </button>
        {reportedUser.id !== me.data?.id && (
          <button
            type="button"
            onClick={() => setConfirming("suspend")}
            className="tm-btn flex-1 border-2 border-danger px-3 text-danger"
          >
            {t("admin.suspend")}
          </button>
        )}
        {reportedUser.role !== "admin" && (
          <button
            type="button"
            onClick={() => setConfirming("delete")}
            className="tm-btn flex-1 bg-danger px-3 text-on-primary"
          >
            {t("admin.delete")}
          </button>
        )}
      </div>
      {confirming && (
        <ConfirmDialog
          title={t(`admin.confirm.${confirming}Title`, { name: reportedUser.displayName })}
          body={t(`admin.confirm.${confirming}Body`)}
          confirmLabel={t(`admin.${confirming}`)}
          danger={confirming !== "restore"}
          busy={act.isPending}
          onConfirm={() => act.mutate(confirming)}
          onCancel={() => setConfirming(null)}
        />
      )}
    </section>
  );
}
