import { useI18n } from "../../i18n/index.jsx";
import { useMe } from "../../lib/api.js";

const LOCALES = { es: "es-AR", en: "en-US" };

// Ícono de traducir (letra con "A"), el mismo del interruptor "Ver traducciones".
export function TranslateIcon({ className = "h-4.5 w-4.5" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 5h8M8 3v2M10 5c-.8 3.6-3 6.4-6 8M6 9c1 1.8 2.6 3.2 4.5 4" />
      <path d="m12.5 21 4-10 4 10M14 17.5h5" />
    </svg>
  );
}

// Texto de error de una traducción (cupo, sin IA, sesión terminada).
function errorText(error, t, lang, plan) {
  if (error?.code === "LIMIT_REACHED") {
    const time = new Date(error.details?.resetAt).toLocaleTimeString(LOCALES[lang], {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const text = t("translate.limit", { time });
    return plan === "plus" ? text : `${text} ${t("translate.plusHint")}`;
  }
  if (["AI_UNAVAILABLE", "SESSION_ENDED"].includes(error?.code)) {
    return t(`translate.errors.${error.code}`);
  }
  return t("common.error");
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

// Burbuja: las propias en lila a la derecha; las del compañero a la izquierda, con su personaje al
// lado del primer mensaje de cada tanda. Los mensajes de texto tienen un botoncito para traducir:
// la traducción aparece debajo, dentro de la misma burbuja, con un "pop".
// `onSurface`: sobre un fondo crema (el historial de un amigo) la burbuja del compañero va en blanco
// para distinguirse. `partnerIsPhoto`: la imagen del compañero es su foto (va en un círculo).
export default function ChatMessage({
  message,
  mine,
  showAvatar,
  partnerAvatar,
  translation,
  onTranslate,
  onSurface = false,
  partnerIsPhoto = false,
}) {
  const { t, lang } = useI18n();
  const { data: me } = useMe();
  const canTranslate = message.kind === "text" && onTranslate;
  const open = translation?.open;
  const bubble = (
    <div
      // min-w-0 y overflow-wrap:anywhere: una palabra muy larga (sin espacios) se parte en líneas en
      // lugar de empujar la burbuja fuera de la pantalla.
      className={`min-w-0 rounded-bubble px-4 py-3 text-lg leading-snug [overflow-wrap:anywhere] ${
        mine
          ? "rounded-br-sm bg-lilac text-ink"
          : `rounded-bl-sm text-text ${onSurface ? "bg-raised" : "bg-tile"}`
      }`}
    >
      {message.kind === "voice" ? (
        <VoiceMessage message={message} />
      ) : (
        <div className="flex items-start gap-3">
          <p className="min-w-0 flex-1 whitespace-pre-wrap">{message.body}</p>
          {canTranslate && (
            <button
              type="button"
              data-translate
              aria-pressed={Boolean(open)}
              aria-label={t("translate.open", { text: message.body })}
              title={t("translate.action")}
              onClick={() => onTranslate(message)}
              className={`-my-0.5 -mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-[background-color,transform] duration-150 ease-out active:scale-85 ${
                open
                  ? mine
                    ? "bg-ink/25"
                    : "bg-text/22"
                  : mine
                    ? "bg-ink/12 hover:bg-ink/18"
                    : "bg-text/10 hover:bg-text/16"
              }`}
            >
              <TranslateIcon />
            </button>
          )}
        </div>
      )}
      {open && (
        <div
          key={translation.status}
          className={`mt-2.5 animate-pop-in border-t pt-2.5 text-base ${
            mine ? "border-ink/20" : "border-text/15"
          }`}
        >
          {translation.status === "loading" && (
            <p role="status" className="italic opacity-70">
              {t("translate.loading")}
            </p>
          )}
          {translation.status === "done" && (
            <p data-testid="translation-result" lang={lang} className="italic">
              {translation.translation}
            </p>
          )}
          {translation.status === "error" && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {errorText(translation.error, t, lang, me?.plan)}
            </p>
          )}
        </div>
      )}
    </div>
  );
  if (mine) {
    return (
      <li
        data-testid="message"
        data-kind={message.kind}
        className="flex max-w-4/5 flex-col self-end"
      >
        {bubble}
      </li>
    );
  }
  return (
    <li
      data-testid="message"
      data-kind={message.kind}
      className="flex max-w-11/12 flex-col self-start"
    >
      <div className="flex items-end gap-2">
        <span aria-hidden="true" className="flex w-9.5 shrink-0 justify-center">
          {showAvatar && partnerAvatar && (
            <img
              src={partnerAvatar}
              alt=""
              className={partnerIsPhoto ? "h-9.5 w-9.5 rounded-full object-cover" : "w-9.5"}
            />
          )}
        </span>
        {bubble}
      </div>
    </li>
  );
}
