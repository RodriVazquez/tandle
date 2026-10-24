import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n/index.jsx";

const MAX_LENGTH = 1000;

function Message({ message, mine }) {
  return (
    <li
      data-testid="message"
      data-kind={message.kind}
      className={`max-w-[80%] rounded-card px-4 py-2 ${
        mine
          ? "self-end bg-primary-strong text-on-primary"
          : "self-start border border-border bg-surface text-text"
      }`}
    >
      {message.kind === "voice" ? (
        <VoiceMessage message={message} />
      ) : (
        <p className="whitespace-pre-wrap break-words">{message.body}</p>
      )}
    </li>
  );
}

// Nota de voz: el audio se sirve por la ruta con guarda (sólo participantes).
function VoiceMessage({ message }) {
  const { t } = useI18n();
  return (
    <audio
      controls
      preload="metadata"
      aria-label={t("voice.note")}
      src={`/api/sessions/${message.sessionId}/voice/${message.id}`}
      className="max-w-full"
    >
      <track kind="captions" />
    </audio>
  );
}

// Lista de mensajes y campo para escribir. `onSend(body)` devuelve el ack del servidor.
export default function SessionChat({ messages, meId, onSend, disabled }) {
  const { t } = useI18n();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [errorKey, setErrorKey] = useState(null);
  const listEnd = useRef(null);

  // Al llegar un mensaje nuevo, la lista se desplaza hasta el último.
  const count = messages.length;
  useEffect(() => {
    if (count > 0) {
      listEnd.current?.scrollIntoView({ block: "end" });
    }
  }, [count]);

  async function handleSubmit(event) {
    event.preventDefault();
    const text = body.trim();
    if (!text || sending) {
      return;
    }
    setSending(true);
    const ack = await onSend(text);
    setSending(false);
    if (ack?.ok) {
      setBody("");
      setErrorKey(null);
    } else {
      setErrorKey(`session.errors.${ack?.error?.code ?? "INTERNAL"}`);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <ul className="flex flex-1 flex-col gap-2 overflow-y-auto" aria-live="polite">
        {messages.length === 0 && (
          <li className="self-center text-sm text-text-muted">{t("session.noMessages")}</li>
        )}
        {messages.map((message) => (
          <Message key={message.id} message={message} mine={message.senderId === meId} />
        ))}
        <li ref={listEnd} aria-hidden="true" />
      </ul>
      <form onSubmit={handleSubmit} className="flex flex-col gap-1">
        <label htmlFor="session-message" className="font-semibold">
          {t("session.message")}
        </label>
        <div className="flex gap-2">
          <input
            id="session-message"
            type="text"
            maxLength={MAX_LENGTH}
            autoComplete="off"
            disabled={disabled}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            className="min-h-11 flex-1 rounded-input border border-border bg-surface px-3 text-text focus:border-primary"
          />
          <button
            type="submit"
            disabled={disabled || sending || body.trim() === ""}
            className="min-h-11 rounded-full bg-primary-strong px-5 font-semibold text-on-primary disabled:opacity-50"
          >
            {t("session.send")}
          </button>
        </div>
        <p className="text-right text-sm text-text-muted">
          {body.length}/{MAX_LENGTH}
        </p>
        {errorKey && (
          <p role="alert" className="text-danger">
            {t(errorKey)}
          </p>
        )}
      </form>
    </div>
  );
}
