import Avatar from "../../components/Avatar.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { Spark } from "../session/SuggestionParts.jsx";
import { MockBubble } from "./MockChat.jsx";

const ICON = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

// Pantalla de la sesión en celular (SessionMobile): el compañero arriba, la franja celeste del
// idioma con el reloj y la barra de avance, el chat (con una traducción abierta) y el campo para
// escribir con la estrellita de sugerencias y el micrófono. Blanca en modo claro y oscura en oscuro.
export default function MockSession() {
  const { t } = useI18n();
  const language = t("landing.mock.learning");
  return (
    <div className="flex h-full flex-col bg-raised text-text dark:bg-bg">
      <div className="flex items-center gap-3 border-b border-border px-4 pt-5 pb-3">
        <span className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center">
          <svg aria-hidden="true" {...ICON} className="h-6 w-6" strokeWidth="2.4">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
        </span>
        <Avatar preset="zeli" size="md" decorative />
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="truncate font-display text-2xl leading-tight font-extrabold tracking-tight">
            {t("landing.mock.partner")}
          </p>
          <p className="truncate text-sm font-bold text-text-muted">
            {t("landing.mock.partnerLangs")}
          </p>
        </div>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-outline">
          <svg aria-hidden="true" {...ICON} className="h-5.5 w-5.5" strokeWidth="2.2">
            <rect x="2.5" y="6" width="13" height="12" rx="3" />
            <path d="M15.5 10.5 21.5 7v10l-6-3.5" />
          </svg>
        </span>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-outline">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5.5 w-5.5" fill="currentColor">
            <circle cx="5.5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="18.5" cy="12" r="2" />
          </svg>
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pt-3 pb-6">
        <div
          data-theme="light"
          className="flex flex-col gap-2 rounded-2xl bg-session-head px-4 pt-3 pb-3.5 text-on-session-head"
        >
          <div className="flex items-center gap-4">
            <p className="flex-1 font-display text-lg leading-tight font-extrabold tracking-tight">
              {t("session.speakNow", { language })}
            </p>
            <p className="font-display text-lg leading-none font-black tracking-tight tabular-nums">
              04:12
            </p>
          </div>
          <p className="-mt-1 text-xs leading-snug font-semibold">{t("session.youPractice")}</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-track">
            <div className="h-full w-[58%] rounded-full bg-on-session-head" />
          </div>
        </div>

        <div className="mt-auto flex flex-col gap-2">
          <MockBubble text={t("landing.mock.theirs1")} lang={t("landing.mock.learningCode")} />
          <MockBubble mine text={t("landing.mock.mine1")} lang={t("landing.mock.learningCode")} />
          <MockBubble
            text={t("landing.mock.theirs2")}
            lang={t("landing.mock.learningCode")}
            translation={t("landing.mock.translation2")}
          />
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <span className="tm-field flex min-w-0 flex-1 items-center border-field text-text-muted">
            {t("session.placeholder", { language })}
          </span>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-outline">
            <Spark full className="h-6 w-6" />
          </span>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-outline">
            <svg aria-hidden="true" {...ICON} className="h-6 w-6" strokeWidth="2.2">
              <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
}
