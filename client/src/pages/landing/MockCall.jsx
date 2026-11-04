import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";
import { Spark } from "../session/SuggestionParts.jsx";

function Icon({ children }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-7 w-7"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const CAMERA = (
  <>
    <rect x="2.5" y="6" width="13" height="12" rx="3" />
    <path d="M15.5 10.5 21.5 7v10l-6-3.5" />
  </>
);
const MIC = (
  <>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
  </>
);
const SLASH = <path d="M3 3l18 18" />;
const CHAT = (
  <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z" />
);
const HANGUP = (
  <path d="M3.5 13.5c4.7-4 12.3-4 17 0l-1.8 2.3a1 1 0 0 1-1.3.2l-2.4-1.5a1 1 0 0 1-.5-.9v-1.4a11 11 0 0 0-5 0v1.4a1 1 0 0 1-.5.9L6.6 16a1 1 0 0 1-1.3-.2l-1.8-2.3Z" />
);

// Botón redondo de la llamada (CallControls): crema si está prendido, translúcido si está apagado.
function CallButton({ off = false, children }) {
  return (
    <span
      className={`flex h-13 w-13 items-center justify-center rounded-full ${
        off ? "border border-cream/25 bg-cream/15 text-cream" : "bg-cream text-ink"
      }`}
    >
      {children}
    </span>
  );
}

// Videollamada en celular (CallScreen): fondo oscuro, la tarjeta con el nombre, la calidad, el idioma
// de la fase y el reloj; tu vista previa arriba a la derecha; la cara del otro en el centro (su
// personaje, con la cámara apagada) y abajo ideas, chat, cámara, micrófono y colgar. `partner` y `me`
// son personajes; `micOff`: el micrófono apagado.
export default function MockCall({ name, partner, me, micOff = false }) {
  const { t } = useI18n();
  return (
    <div className="tm-stage relative flex h-full flex-col overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center px-8">
        <div className="flex aspect-square w-68 items-center justify-center rounded-[22%] border border-cream/12 bg-cream/10 p-[7%]">
          <img src={CHARACTERS[partner]} alt="" className="w-full object-contain" />
        </div>
      </div>

      <div className="relative flex items-start justify-between gap-3 px-4 pt-6">
        <div className="flex w-60 flex-col gap-2 rounded-3xl border border-cream/12 bg-cream/8 px-4 pt-3 pb-4">
          <div className="flex items-center justify-between gap-3">
            <p className="truncate font-display text-2xl leading-tight font-extrabold">{name}</p>
            <span className="shrink-0 rounded-full border border-cream/30 px-2.5 py-0.5 text-sm font-extrabold text-cream/80">
              HD 720p
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 font-display font-extrabold">
            <span className="truncate text-sky">
              {t("session.speakNow", { language: t("landing.mock.learning") })}
            </span>
            <span className="text-xl tabular-nums">04:12</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-cream/15">
            <div className="h-full w-[58%] rounded-full bg-sky" />
          </div>
        </div>
        <div
          data-theme="light"
          className="flex h-32 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl border-4 border-cream bg-surface p-3 shadow-lift"
        >
          <img src={CHARACTERS[me]} alt="" className="max-h-full w-full object-contain" />
        </div>
      </div>

      <div className="relative mt-auto flex items-center justify-center gap-2 px-4 pb-8">
        <CallButton>
          <Spark full className="h-7 w-7" />
        </CallButton>
        <CallButton>
          <Icon>{CHAT}</Icon>
        </CallButton>
        <CallButton>
          <Icon>{CAMERA}</Icon>
        </CallButton>
        <CallButton off={micOff}>
          <Icon>
            {MIC}
            {micOff && SLASH}
          </Icon>
        </CallButton>
        <span className="flex h-13 w-17 items-center justify-center rounded-full bg-terracotta text-cream">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-11 w-11" fill="currentColor">
            {HANGUP}
          </svg>
        </span>
      </div>
    </div>
  );
}
