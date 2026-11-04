import { useEffect, useRef, useState } from "react";
import SendButton from "../../components/SendButton.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { useMe } from "../../lib/api.js";
import ChatMessage from "./ChatMessage.jsx";
import ChatNotice from "./ChatNotice.jsx";
import { learnsLanguageOf } from "./messageLanguage.js";
import PartnerActivity from "./PartnerActivity.jsx";
import { reportActivity, usePartnerActivity } from "./usePartnerActivity.js";
import { useTranslations } from "./useTranslations.js";

const MAX_LENGTH = 1000;

// Lista de mensajes y campo para escribir. `onSend(body)` devuelve el ack del servidor.
// `desktop`: sin márgenes propios y con el botón de enviar rectangular; `extra` va entre el campo y
// el botón de enviar (la nota de voz en escritorio).
// `swap` (celular): el micrófono y el botón de enviar se turnan en el mismo lugar según haya texto.
// `notices`: avisos del sistema ({ id, at, key }, por ejemplo el fin de la videollamada) que se
// intercalan con los mensajes por hora, centrados.
// `scrollbar={false}` (celular): la lista se desplaza igual, pero sin la barrita a la vista.
// `tool`: un botón fijo entre el campo y el micrófono/enviar (la estrellita de sugerencias en celular).
// `inputId`: id del campo (el chat dentro de la videollamada usa otro, porque los dos están montados).
// `above`: algo justo encima del campo (la sugerencia en celular). Si es una función, recibe
// `useText(text)`, que pone ese texto en el campo para editarlo o mandarlo.
export default function SessionChat({
  desktop = false,
  extra = null,
  tool = null,
  notices = [],
  partnerName,
  scrollbar = true,
  above = null,
  swap = false,
  inputId = "session-message",
  sessionId,
  session,
  messages,
  meId,
  onSend,
  disabled,
  partnerAvatar,
  languageName,
}) {
  const { t } = useI18n();
  const { data: me } = useMe();
  const [body, setBody] = useState("");
  const input = useRef(null);
  const hasText = body.trim() !== "";
  function useText(text) {
    setBody(text);
    input.current?.focus();
  }
  const [sending, setSending] = useState(false);
  const [errorKey, setErrorKey] = useState(null);
  const listEnd = useRef(null);
  const translations = useTranslations(sessionId);
  // "Está escribiendo…" en los dos sentidos: lo que hace el compañero y avisarle lo propio.
  const partnerActivity = usePartnerActivity(sessionId, meId);
  useEffect(() => () => reportActivity(sessionId, "idle"), [sessionId]);
  const { closeAll } = translations;
  const form = useRef(null);
  // Un toque fuera de los botones de traducir y del campo para escribir oculta las traducciones.
  useEffect(() => {
    function onPointer(event) {
      if (event.target.closest?.("[data-translate]") || form.current?.contains(event.target)) {
        return;
      }
      closeAll();
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [closeAll]);

  // Mensajes y avisos en una sola línea de tiempo, ordenados por hora (los avisos van centrados).
  const timeline = [
    ...messages.map((message) => ({ message, at: Date.parse(message.createdAt) || 0 })),
    ...notices.map((notice) => ({ notice, at: notice.at })),
  ].sort((a, b) => a.at - b.at);

  // Al llegar un mensaje, un aviso o el "escribiendo…" del compañero, la lista baja hasta el final.
  const count = timeline.length;
  useEffect(() => {
    if (count > 0 || partnerActivity) {
      listEnd.current?.scrollIntoView({ block: "end" });
    }
  }, [count, partnerActivity]);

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
      reportActivity(sessionId, "idle");
      setErrorKey(null);
    } else {
      setErrorKey(`session.errors.${ack?.error?.code ?? "INTERNAL"}`);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <ul
        className={`flex flex-1 flex-col gap-2 overflow-y-auto ${
          !scrollbar
            ? "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            : desktop
              ? // Margen a la derecha para la barrita: en Mac se dibuja encima del contenido.
                "tm-scroll pr-3.5"
              : "justify-end"
        }`}
        aria-live="polite"
      >
        {/* En escritorio los mensajes arrancan abajo (como un chat) y la lista baja con scroll. */}
        {desktop && <li aria-hidden="true" className="mt-auto" />}
        {timeline.length === 0 && (
          <li className="self-center text-sm font-semibold text-text-muted">
            {t("session.noMessages")}
          </li>
        )}
        {timeline.map(({ message, notice }, index) =>
          notice ? (
            <ChatNotice key={notice.id} notice={notice} partnerName={partnerName} />
          ) : (
            <ChatMessage
              key={message.id}
              message={message}
              mine={message.senderId === meId}
              showAvatar={timeline[index - 1]?.message?.senderId !== message.senderId}
              partnerAvatar={partnerAvatar}
              translation={translations.stateOf(message)}
              onTranslate={
                sessionId && learnsLanguageOf(session, message, me?.learningLanguage)
                  ? translations.toggle
                  : null
              }
            />
          ),
        )}
        <PartnerActivity activity={partnerActivity} partnerName={partnerName} />
        <li ref={listEnd} aria-hidden="true" />
      </ul>
      {typeof above === "function" ? above(useText) : above}
      <form
        ref={form}
        onSubmit={handleSubmit}
        className={`flex flex-col gap-1 ${desktop ? "" : "pt-3.5 pb-5.5"}`}
      >
        <label htmlFor={inputId} className="sr-only">
          {t("session.message")}
        </label>
        <div className="flex items-center gap-2.5">
          <input
            ref={input}
            id={inputId}
            type="text"
            maxLength={MAX_LENGTH}
            autoComplete="off"
            disabled={disabled}
            value={body}
            onChange={(event) => {
              setBody(event.target.value);
              reportActivity(sessionId, event.target.value.trim() ? "typing" : "idle");
            }}
            placeholder={languageName ? t("session.placeholder", { language: languageName }) : ""}
            className="tm-field min-w-0 flex-1 border-field"
          />
          {tool}
          {swap ? (
            // Celular, como en WhatsApp: sin texto se ve el micrófono; al escribir, el micrófono se va
            // (se achica y se apaga) y aparece el botón de enviar en el mismo lugar.
            <div className="relative h-12 w-12 shrink-0">
              <div
                inert={hasText}
                aria-hidden={hasText}
                className={`absolute inset-0 transition-[scale,opacity] duration-200 ease-out ${
                  hasText ? "pointer-events-none scale-50 opacity-0" : "scale-100 opacity-100"
                }`}
              >
                {extra}
              </div>
              <div
                inert={!hasText}
                aria-hidden={!hasText}
                className={`absolute inset-0 transition-[scale,opacity] duration-200 ease-out ${
                  hasText ? "scale-100 opacity-100" : "pointer-events-none scale-50 opacity-0"
                }`}
              >
                <SendButton small label={t("session.send")} disabled={disabled || sending} />
              </div>
            </div>
          ) : (
            <>
              {extra}
              <SendButton
                label={t("session.send")}
                disabled={disabled || sending || body.trim() === ""}
                square={desktop}
              />
            </>
          )}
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
