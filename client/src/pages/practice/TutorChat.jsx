import { useEffect, useRef, useState } from "react";
import SendButton from "../../components/SendButton.jsx";
import { useI18n } from "../../i18n/index.jsx";

const MAX_LENGTH = 1000;

// Chat con el tutor: propios a la derecha, del tutor a la izquierda. El campo existe desde el primer
// render (así tiene su nombre accesible), pero sin sesión activa queda oculto a la vista: aparece
// con un fundido recién cuando empieza la sesión.
// `fill` (escritorio): ocupa todo el alto disponible y los mensajes bajan con scroll propio.
export default function TutorChat({ messages, typing, disabled, showInput, onSend, fill = false }) {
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
    <div className={`flex min-h-0 flex-col gap-3 ${fill ? "h-full" : "mt-auto"}`}>
      <ul
        data-testid="tutor-messages"
        className={`flex flex-col gap-2 ${fill ? "tm-scroll min-h-0 flex-1 pr-1" : ""}`}
        aria-live="polite"
      >
        {messages.map((message) => (
          <li
            key={message.id}
            data-testid="tutor-message"
            data-role={message.role}
            className={`max-w-4/5 rounded-bubble px-4 py-3 text-lg leading-snug ${
              message.role === "user"
                ? "self-end rounded-br-sm bg-lilac text-ink"
                : "self-start rounded-bl-sm bg-surface text-text"
            }`}
          >
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </li>
        ))}
        {typing && (
          <li role="status" className="self-start text-sm font-semibold text-text-muted">
            {t("tutor.typing")}
          </li>
        )}
        <li ref={listEnd} aria-hidden="true" />
      </ul>
      <form
        onSubmit={handleSubmit}
        className={
          showInput ? `flex animate-page-in flex-col gap-2 ${fill ? "" : "pb-3.5"}` : "sr-only"
        }
      >
        <label htmlFor="tutor-message" className="text-sm font-bold text-text-muted">
          {t("tutor.message")}
        </label>
        <div className="flex items-center gap-2.5">
          <input
            id="tutor-message"
            type="text"
            maxLength={MAX_LENGTH}
            autoComplete="off"
            disabled={disabled}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={disabled ? t("tutor.placeholder") : ""}
            className="tm-field min-w-0 flex-1 border-field transition-opacity duration-200 disabled:opacity-55"
          />
          <SendButton label={t("tutor.send")} disabled={disabled || body.trim() === ""} />
        </div>
      </form>
    </div>
  );
}
