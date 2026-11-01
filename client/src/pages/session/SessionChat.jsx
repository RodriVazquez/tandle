import { useEffect, useRef, useState } from "react";
import SendButton from "../../components/SendButton.jsx";
import { useI18n } from "../../i18n/index.jsx";

const MAX_LENGTH = 1000;

// Burbuja: las propias en lila a la derecha; las del compañero en el tono de recuadro (se distingue
// también sobre la tarjeta de la charla en escritorio), a la izquierda,
// con su personaje al lado del primer mensaje de cada tanda.
function Message({ message, mine, showAvatar, partnerAvatar }) {
  const bubble = (
    <div
      className={`rounded-bubble px-4 py-3 text-lg leading-snug ${
        mine ? "rounded-br-sm bg-lilac text-ink" : "rounded-bl-sm bg-tile text-text"
      }`}
    >
      {message.kind === "voice" ? (
        <VoiceMessage message={message} />
      ) : (
        <p className="whitespace-pre-wrap break-words">{message.body}</p>
      )}
    </div>
  );
  if (mine) {
    return (
      <li data-testid="message" data-kind={message.kind} className="max-w-4/5 self-end">
        {bubble}
      </li>
    );
  }
  return (
    <li
      data-testid="message"
      data-kind={message.kind}
      className="flex max-w-11/12 items-end gap-2 self-start"
    >
      <span aria-hidden="true" className="flex w-9.5 shrink-0 justify-center">
        {showAvatar && partnerAvatar && <img src={partnerAvatar} alt="" className="w-9.5" />}
      </span>
      {bubble}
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
export default function SessionChat({
  messages,
  meId,
  onSend,
  disabled,
  partnerAvatar,
  languageName,
}) {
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
      <ul className="flex flex-1 flex-col justify-end gap-2 overflow-y-auto" aria-live="polite">
        {messages.length === 0 && (
          <li className="self-center text-sm font-semibold text-text-muted">
            {t("session.noMessages")}
          </li>
        )}
        {messages.map((message, index) => (
          <Message
            key={message.id}
            message={message}
            mine={message.senderId === meId}
            showAvatar={messages[index - 1]?.senderId !== message.senderId}
            partnerAvatar={partnerAvatar}
          />
        ))}
        <li ref={listEnd} aria-hidden="true" />
      </ul>
      <form onSubmit={handleSubmit} className="flex flex-col gap-1 pt-3.5 pb-5.5">
        <label htmlFor="session-message" className="sr-only">
          {t("session.message")}
        </label>
        <div className="flex items-center gap-2.5">
          <input
            id="session-message"
            type="text"
            maxLength={MAX_LENGTH}
            autoComplete="off"
            disabled={disabled}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={languageName ? t("session.placeholder", { language: languageName }) : ""}
            className="tm-field min-w-0 flex-1 border-field"
          />
          <SendButton
            label={t("session.send")}
            disabled={disabled || sending || body.trim() === ""}
          />
        </div>
        {body.length > MAX_LENGTH - 100 && (
          <p className="text-right text-sm text-text-muted">
            {body.length}/{MAX_LENGTH}
          </p>
        )}
        {errorKey && (
          <p role="alert" className="font-semibold text-danger">
            {t(errorKey)}
          </p>
        )}
      </form>
    </div>
  );
}
