import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";
import ConfirmDialog from "./ConfirmDialog.jsx";
import ContactMessage from "./ContactMessage.jsx";

const TABS = ["new", "answered"];

// Panel "Mensajes de contacto": las consultas del formulario de Contacto (y los pedidos de Plus),
// nuevas o respondidas, con un buscador por nombre, email, motivo o mensaje.
export default function ContactMessages() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("new");
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const [deleting, setDeleting] = useState(null);
  const contacts = useQuery({
    queryKey: ["admin", "contacts", status, term],
    queryFn: () => api.get(`/api/admin/contacts?status=${status}&q=${encodeURIComponent(term)}`),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin", "contacts"] });
  const answer = useMutation({
    mutationFn: (id) => api.post(`/api/admin/contacts/${id}/answered`),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id) => api.del(`/api/admin/contacts/${id}`),
    onSuccess: () => {
      setDeleting(null);
      refresh();
    },
  });

  function submit(event) {
    event.preventDefault();
    setTerm(text.trim());
  }

  return (
    <section
      data-testid="admin-contacts"
      className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-raised p-6 md:p-7 lg:col-span-2"
    >
      <h2 className="font-display text-2xl font-extrabold tracking-tight">
        {t("admin.contacts.title")}
      </h2>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="flex gap-2">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={status === tab}
              onClick={() => setStatus(tab)}
              className={`tm-btn min-h-11 border-2 px-4 text-sm ${
                status === tab
                  ? "border-primary-strong bg-primary-strong text-on-primary"
                  : "border-outline hover:bg-surface"
              }`}
            >
              {t(`admin.contacts.tabs.${tab}`)}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="flex flex-col gap-2 md:w-96">
          <label htmlFor="admin-contacts-search" className="text-sm font-bold text-text-muted">
            {t("admin.contacts.searchLabel")}
          </label>
          <div className="flex gap-2">
            <input
              id="admin-contacts-search"
              type="search"
              value={text}
              maxLength={100}
              onChange={(event) => setText(event.target.value)}
              className="tm-field min-w-0 flex-1 border-outline"
            />
            <button
              type="submit"
              className="tm-btn shrink-0 rounded-xl bg-primary-strong px-5 text-on-primary"
            >
              {t("admin.search")}
            </button>
          </div>
        </form>
      </div>
      {contacts.isPending && (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="h-32 animate-pulse rounded-tile bg-surface"
        />
      )}
      {contacts.isError && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-danger">
            {t("common.error")}
          </p>
          <button
            type="button"
            onClick={() => contacts.refetch()}
            className="tm-btn border-2 border-outline px-5"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {(answer.error || remove.error) && (
        <p role="alert" className="text-danger">
          {t("common.error")}
        </p>
      )}
      {contacts.data?.length === 0 && (
        <p className="text-lg text-text-muted">
          {term ? t("admin.contacts.noResults") : t(`admin.contacts.empty.${status}`)}
        </p>
      )}
      {contacts.data?.length > 0 && (
        <ul className="grid gap-3 lg:grid-cols-2">
          {contacts.data.map((contact) => (
            <ContactMessage
              key={contact.id}
              contact={contact}
              busy={answer.isPending || remove.isPending}
              onAnswered={() => answer.mutate(contact.id)}
              onDelete={() => {
                remove.reset();
                setDeleting(contact);
              }}
            />
          ))}
        </ul>
      )}
      {deleting && (
        <ConfirmDialog
          title={t("admin.contacts.confirmTitle", { name: deleting.name })}
          body={t("admin.contacts.confirmBody")}
          confirmLabel={t("admin.contacts.delete")}
          danger
          busy={remove.isPending}
          error={remove.error ? t("common.error") : null}
          onConfirm={() => remove.mutate(deleting.id)}
          onCancel={() => setDeleting(null)}
        />
      )}
    </section>
  );
}
