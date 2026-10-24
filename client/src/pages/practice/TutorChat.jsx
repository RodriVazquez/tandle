import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n/index.jsx";

const MAX_LENGTH = 1000;

// Chat con el tutor: propios a la derecha, del tutor a la izquierda. El campo se muestra siempre
// (deshabilitado sin sesión activa) para que tenga su nombre accesible desde el primer render.
export default function TutorChat({ messages, typing, disabled, onSend }) {
  const { t } = useI18n();
  const [body, setBody] = useState("");
  const listEnd = useRef(null);

  const count = messages.length;
  useEffect(() => {
    if (count > 0 || typing) {
      listEnd.current?.scrollIntoView({ block: "end" });
    }
  }, [count, typing]);

  async function handleSubmit(event) {
    event.preventDefault();
    const text = body.trim();
    if (!text || disabled) {
      return;
    }
    if (await onSend(text)) {
      setBody("");
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <ul data-testid="tutor-messages" className="flex flex-col gap-2" aria-live="polite">
        {messages.map((message) => (
          <li
            key={message.id}
            data-testid="tutor-message"
            data-role={message.role}
            className={`max-w-[80%] rounded-card px-4 py-2 ${
              message.role === "user"
                ? "self-end bg-primary-strong text-on-primary"
                : "self-start border border-border bg-surface text-text"
            }`}
          >
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </li>
        ))}
        {typing && (
          <li role="status" className="self-start text-sm text-text-muted">
            {t("tutor.typing")}
          </li>
        )}
        <li ref={listEnd} aria-hidden="true" />
      </ul>
      <form onSubmit={handleSubmit} className="flex flex-col gap-1">
        <label htmlFor="tutor-message" className="font-semibold">
          {t("tutor.message")}
        </label>
        <div className="flex gap-2">
          <input
            id="tutor-message"
            type="text"
            maxLength={MAX_LENGTH}
            autoComplete="off"
            disabled={disabled}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            className="min-h-11 min-w-0 flex-1 rounded-input border border-border bg-surface px-3 text-text focus:border-primary disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={disabled || body.trim() === ""}
            className="min-h-11 rounded-full bg-primary-strong px-5 font-semibold text-on-primary disabled:opacity-50"
          >
            {t("tutor.send")}
          </button>
        </div>
      </form>
    </div>
  );
}
