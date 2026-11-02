import { useMutation } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import carta from "../../assets/decoraciones/carta.svg";
import cartaAbierta from "../../assets/decoraciones/carta_abierta.svg";
import cartaAzul from "../../assets/decoraciones/carta_azul.svg";
import cartaSobre from "../../assets/decoraciones/carta_sobre.svg";
import buzon from "../../assets/decoraciones/buzon.svg";
import fondoBorde from "../../assets/decoraciones/fondo_formas_borde.svg";
import fondoFormas from "../../assets/decoraciones/fondo_formas.svg";
import zeliAnteojos from "../../assets/personajes/zeli_anteojos.svg";
import FieldHint from "../../components/FieldHint.jsx";
import Logo from "../../components/Logo.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { api } from "../../lib/api.js";

export const route = { path: "/contacto", layout: "bare", guard: "public" };

// Contrato esperado del servidor (todavía no existe):
//   POST /api/contact  { name, email, reason, message }
//   201 → { data: {} }
//   400 → { error: { code: "VALIDATION_ERROR", details: { <campo>: "..." } } }
//   429 → { error: { code: "RATE_LIMITED" } }
const FIELDS = [
  { name: "name", type: "text", autoComplete: "name", maxLength: 60 },
  { name: "email", type: "email", autoComplete: "email", maxLength: 254 },
];

const REASON_MAX = 100;
const MESSAGE_MAX = 1000;

// Sugerencias que van rotando en el campo "Motivo", cada una con su color. Con Tab (y el campo
// vacío) se escribe la que se está mostrando.
const REASONS = [
  { key: "love", color: "#d9578a" },
  { key: "bug", color: "#3f7fd0" },
  { key: "suggestion", color: "#8a63d2" },
  { key: "idea", color: "#c4932f" },
  { key: "account", color: "#2f9e5b" },
];

// Tiempos del efecto máquina de escribir (ms).
const TYPE_MS = 65;
const HOLD_MS = 1500;
const DELETE_MS = 30;
const NEXT_MS = 350;
const REDUCED_MOTION_MS = 2800;

// Separa en caracteres "visibles" para que un emoji (⛈️ son dos códigos) no quede a medias.
function splitGraphemes(text) {
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    return Array.from(segmenter.segment(text), (part) => part.segment);
  }
  return Array.from(text);
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

// Escribe cada texto letra por letra, lo deja un momento, lo borra y pasa al siguiente. Sólo corre
// mientras `active`. Con "reducir movimiento" muestra cada texto entero y rota sin animar.
function useTypewriter(texts, active) {
  const [state, setState] = useState({ index: 0, count: 0, phase: "typing" });
  const chars = useMemo(() => splitGraphemes(texts[state.index]), [texts, state.index]);

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const total = chars.length;
    const nextText = { index: (state.index + 1) % texts.length, count: 0, phase: "typing" };
    let delay;
    let next;
    if (prefersReducedMotion()) {
      delay = REDUCED_MOTION_MS;
      next = { ...nextText, count: Number.POSITIVE_INFINITY };
    } else if (state.phase === "typing") {
      delay = state.count < total ? TYPE_MS : HOLD_MS;
      next = state.count < total ? { ...state, count: state.count + 1 } : { ...state, phase: "deleting" };
    } else {
      delay = state.count > 0 ? DELETE_MS : NEXT_MS;
      next = state.count > 0 ? { ...state, count: state.count - 1 } : nextText;
    }
    const id = window.setTimeout(() => setState(next), delay);
    return () => window.clearTimeout(id);
  }, [active, state, chars, texts.length]);

  return { index: state.index, shown: chars.slice(0, state.count).join("") };
}

const ERROR_KEYS = {
  RATE_LIMITED: "auth.rateLimited",
  VALIDATION_ERROR: "contact.invalid",
};

const EMPTY = { name: "", email: "", reason: "", message: "" };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Revisión rápida antes de enviar, para no viajar al servidor con campos vacíos. El servidor
// valida de nuevo y sus errores se muestran igual.
function validate(values) {
  const errors = {};
  for (const key of ["name", "reason", "message"]) {
    if (!values[key].trim()) {
      errors[key] = true;
    }
  }
  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = true;
  }
  return errors;
}

// Zeli con anteojos leyendo la carta: Zeli arriba a la derecha (espejado, para que mire hacia
// abajo a la izquierda) y la carta apenas inclinada abajo a la izquierda. Ambos flotan, y las
// cartitas chicas revolotean alrededor. Con `mailbox`, el buzón queda detrás, a la derecha, y un
// halo del color de fondo tapa las formitas del fondo detrás del grupo.
function ReadingZeli({ className = "", mailbox = false }) {
  return (
    <div aria-hidden="true" className={`relative aspect-square ${className}`}>
      {mailbox && (
        <>
          <div className="absolute -inset-[8%] -z-10 rounded-full bg-bg blur-2xl" />
          <Mailbox />
          <ZeliDecor />
        </>
      )}
      <Letters />
      <div className="pointer-events-none absolute top-0 right-0 w-[72%] -scale-x-100">
        <img src={zeliAnteojos} alt="" className="pointer-events-none w-full rotate-6 tm-float-a" />
      </div>
      <div className="absolute bottom-[2%] left-[-2%] w-[46%] transition duration-300 ease-smooth hover:-translate-y-2 hover:-rotate-4">
        <img src={carta} alt="" className="pointer-events-none w-full -rotate-8 tm-float-soft-b" />
      </div>
    </div>
  );
}

// Cartitas chicas alrededor de Zeli (posiciones relativas a su bloque). Cada una flota y, al pasar
// el mouse, se corre y gira un poco: el movimiento del hover va en el contenedor y la flotación en
// la imagen, así no se pisan.
const LETTERS = [
  {
    src: cartaSobre,
    place: "left-[2%] top-[4%] w-[27%]",
    tilt: "-rotate-12 tm-float-soft-a",
    hover: "hover:-translate-y-2 hover:-rotate-6",
  },
  {
    src: cartaAzul,
    place: "right-[-10%] bottom-[8%] w-[22%]",
    tilt: "rotate-9 tm-float-soft-b",
    hover: "hover:-translate-y-1.5 hover:rotate-8",
  },
  {
    src: cartaAbierta,
    place: "left-[30%] -top-[14%] w-[24%]",
    tilt: "-rotate-3 tm-float-soft-a",
    hover: "hover:translate-x-1.5 hover:-translate-y-1.5 hover:rotate-5",
  },
];

// Formita de color suelta: se recorta del fondo de formas de colores (mosaico de 900 × 900), así
// usa las mismas formas. `at` es el centro de la forma dentro de ese archivo y `scale` el tamaño.
const SHAPE_BOX = 84;

function Shape({ at: [x, y], scale = 0.6, className = "" }) {
  const size = SHAPE_BOX * scale;
  return (
    <div
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${fondoFormas})`,
        backgroundSize: `${900 * scale}px`,
        backgroundPosition: `${-(x - SHAPE_BOX / 2) * scale}px ${-(y - SHAPE_BOX / 2) * scale}px`,
      }}
      className={`pointer-events-none absolute ${className}`}
    />
  );
}

// Formas del archivo que se usan (centro de cada una).
const SHAPES = {
  pinkStar: [601.5, 122.2],
  peachBlob: [89.7, 240.4],
  butterSquiggle: [303.0, 526.3],
  skyStar: [286.8, 758.1],
  lilacFlower: [81.3, 724.8],
  butterStar: [668.4, 777.4],
  mintBlob: [778.3, 311.2],
  skyMoon: [356.7, 106.7],
  pinkSquiggle: [778.1, 560.2],
  mintFlower: [199.5, 115.9],
};

// Cartita suelta con el mismo hover que las de Zeli.
function LooseLetter({ src, className, tilt }) {
  return (
    <div
      aria-hidden="true"
      className={`absolute transition duration-300 ease-smooth hover:-translate-y-2 hover:rotate-4 ${className}`}
    >
      <img src={src} alt="" className={`pointer-events-none w-full ${tilt}`} />
    </div>
  );
}

// Decoración alrededor del formulario (posiciones en px desde su esquina superior izquierda). Las
// del margen izquierdo sólo aparecen si la pantalla deja lugar.
function FormDecor() {
  const gutter = "hidden min-[1440px]:block";
  return (
    <>
      <LooseLetter src={cartaSobre} tilt="-rotate-12 tm-float-soft-a" className={`top-[-12px] left-[-172px] w-25 ${gutter}`} />
      <Shape at={SHAPES.peachBlob} className={`top-[26px] left-[-50px] tm-float-soft-b ${gutter}`} />
      <Shape at={SHAPES.butterSquiggle} className={`top-[123px] left-[-116px] tm-float-soft-a ${gutter}`} />
      <Shape at={SHAPES.lilacFlower} className={`top-[481px] left-[-105px] tm-float-soft-b ${gutter}`} />
      <Shape at={SHAPES.pinkStar} className="top-[-56px] left-[529px] tm-float-soft-b" />
      <Shape at={SHAPES.skyStar} className="top-[204px] left-[564px] tm-float-soft-a" />
      <Shape at={SHAPES.butterStar} className="top-[525px] left-[572px] tm-float-soft-b" />
    </>
  );
}

// Decoración alrededor de Zeli y el buzón (en % del bloque, para que acompañe su tamaño).
function ZeliDecor() {
  return (
    <>
      <Shape at={SHAPES.mintBlob} className="top-[-17.5%] left-[87.5%] tm-float-soft-a" />
      <Shape at={SHAPES.skyMoon} className="top-[-7.5%] left-[147%] tm-float-soft-b" />
      <Shape at={SHAPES.pinkSquiggle} scale={0.9} className="top-[81.4%] left-[45.4%] tm-float-soft-a" />
      <Shape at={SHAPES.mintFlower} className="top-[92%] left-[120.8%] tm-float-soft-b" />
      <LooseLetter src={cartaAzul} tilt="rotate-10 tm-float-soft-b" className="top-[43.6%] left-[122.7%] w-[19.2%]" />
    </>
  );
}

// Buzón detrás de Zeli: se sacude al hacerle clic (sólo decorativo).
function Mailbox() {
  const [shaking, setShaking] = useState(false);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: es sólo decorativo, no una acción.
    // biome-ignore lint/a11y/useKeyWithClickEvents: es sólo decorativo, no una acción.
    <img
      src={buzon}
      alt=""
      data-shaking={shaking || undefined}
      onClick={() => setShaking(true)}
      onAnimationEnd={(event) => {
        if (event.animationName === "mailbox-shake") {
          setShaking(false);
        }
      }}
      className="absolute -top-[14%] left-[72%] w-[64%] max-w-none cursor-pointer rotate-3 tm-shake"
    />
  );
}

function Letters() {
  return LETTERS.map(({ src, place, tilt, hover }) => (
    <div key={src} className={`absolute transition duration-300 ease-smooth ${place} ${hover}`}>
      <img src={src} alt="" className={`pointer-events-none w-full ${tilt}`} />
    </div>
  ));
}

const input = "tm-field w-full border-outline";

export default function ContactPage() {
  const { t } = useI18n();
  const [values, setValues] = useState(EMPTY);
  const [localErrors, setLocalErrors] = useState({});
  const [reasonFocused, setReasonFocused] = useState(false);

  // Las sugerencias se escriben solas sólo mientras el campo está vacío.
  const reasonEmpty = values.reason === "";
  const reasonTexts = useMemo(() => REASONS.map((r) => t(`contact.reasons.${r.key}`)), [t]);
  const typed = useTypewriter(reasonTexts, reasonEmpty);

  const send = useMutation({
    mutationFn: (body) => api.post("/api/contact", body),
    onSuccess: () => {
      setValues(EMPTY);
      setLocalErrors({});
    },
  });

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    if (localErrors[name]) {
      setLocalErrors((current) => ({ ...current, [name]: false }));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const errors = validate(values);
    setLocalErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }
    send.mutate({
      name: values.name.trim(),
      email: values.email.trim(),
      reason: values.reason.trim(),
      message: values.message.trim(),
    });
  }

  const serverErrors = send.error?.details ?? {};
  const hasError = (name) => Boolean(localErrors[name] || serverErrors[name]);
  const errorKey = send.error ? (ERROR_KEYS[send.error.code] ?? "common.error") : null;

  function fieldProps(name, extraDescribedBy) {
    const id = `contact-${name}`;
    const describedBy = [hasError(name) ? `${id}-error` : null, extraDescribedBy]
      .filter(Boolean)
      .join(" ");
    return {
      id,
      name,
      "aria-invalid": hasError(name),
      "aria-describedby": describedBy || undefined,
      value: values[name],
      onChange: (event) => update(name, event.target.value),
    };
  }

  function fieldError(name) {
    if (!hasError(name)) {
      return null;
    }
    return (
      <p id={`contact-${name}-error`} className="text-sm text-danger">
        {t(`contact.errors.${name}`)}
      </p>
    );
  }

  const reason = REASONS[typed.index];
  const reasonText = reasonTexts[typed.index];

  function handleReasonKeyDown(event) {
    if (event.key === "Tab" && !event.shiftKey && reasonEmpty) {
      event.preventDefault();
      update("reason", reasonText);
    }
  }

  return (
    // En escritorio, formitas grises chicas sólo en los bordes: el fondo repetido va detrás de todo
    // y el formulario y Zeli tienen cada uno un "parche" difuso del color de fondo que lo tapa.
    <div className="relative isolate min-h-dvh overflow-x-clip">
      <div
        aria-hidden="true"
        style={{ backgroundImage: `url(${fondoBorde})` }}
        className="pointer-events-none absolute inset-0 -z-20 hidden bg-[length:700px_700px] bg-repeat lg:block dark:opacity-20"
      />
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-8 px-6 pt-8.5 pb-12 text-text md:max-w-330 md:px-8 md:pt-6 lg:gap-20 lg:pt-4 lg:pb-12">
      <Link to="/" className="flex items-center gap-2.5 self-start font-display tm-title">
        <Logo />
        {t("app.name")}
      </Link>

      {/* Celular y tablet: Zeli leyendo (con las cartitas) arriba del formulario.
          Escritorio (lg): el formulario a la izquierda y Zeli, grande, a la derecha. Arriba queda
          lugar libre para la barra de navegación. */}
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-[clamp(40px,5vw,96px)]">
        <ReadingZeli className="mx-auto mt-4 w-56 lg:hidden" />

        <div className="relative mx-auto flex w-full max-w-160 flex-col gap-6 lg:mx-0 lg:gap-5">
          <div
            aria-hidden="true"
            className="absolute -inset-x-12 -top-10 -bottom-10 -z-10 hidden rounded-[64px] bg-bg blur-2xl lg:block"
          />
          <div aria-hidden="true" className="hidden lg:contents">
            <FormDecor />
          </div>
          <header className="flex flex-col gap-4 lg:gap-2.5">
            <h1 className="font-display text-display font-extrabold md:text-[clamp(64px,7vw,96px)] lg:text-[clamp(52px,4.6vw,72px)]">
              {t("contact.title")}
            </h1>
            <p className="text-lg leading-snug text-pretty text-text-muted md:text-xl lg:text-lg">
              {t("contact.subtitle")}
            </p>
          </header>

          <form className="flex flex-col gap-4 lg:gap-3" onSubmit={handleSubmit} noValidate>
            <div className="grid gap-4 md:grid-cols-2 lg:gap-3">
              {FIELDS.map((field) => (
                <div key={field.name} className="flex flex-col gap-2.5 lg:gap-2">
                  <label htmlFor={`contact-${field.name}`} className="font-semibold">
                    {t(`contact.${field.name}`)}
                  </label>
                  <input
                    {...fieldProps(field.name)}
                    type={field.type}
                    autoComplete={field.autoComplete}
                    maxLength={field.maxLength}
                    required
                    className={input}
                  />
                  {fieldError(field.name)}
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2.5 lg:gap-2">
              <label htmlFor="contact-reason" className="font-semibold">
                {t("contact.reason")}
              </label>
              <div
                className="relative"
                onFocus={() => setReasonFocused(true)}
                onBlur={() => setReasonFocused(false)}
              >
                <input
                  {...fieldProps("reason", "contact-reason-hint")}
                  type="text"
                  autoComplete="off"
                  maxLength={REASON_MAX}
                  required
                  onKeyDown={handleReasonKeyDown}
                  className={input}
                />
                {/* Sugerencia que se escribe sola (hace de placeholder), con su color y un cursor. */}
                {reasonEmpty && (
                  <span
                    aria-hidden="true"
                    style={{ color: reason.color }}
                    className="pointer-events-none absolute inset-y-0 right-5 left-5 flex items-center overflow-hidden text-[17px] font-semibold whitespace-pre"
                  >
                    {typed.shown}
                    <span className="ml-0.5 inline-block h-[1.15em] w-0.5 rounded-full bg-current tm-caret" />
                  </span>
                )}
              </div>
              {/* La ayuda de Tab sólo tiene sentido con teclado (no en pantallas táctiles). */}
              <div className="[@media(hover:none)]:hidden">
                <FieldHint open={reasonFocused && reasonEmpty} id="contact-reason-hint">
                  {t("contact.reasonHint")}
                </FieldHint>
              </div>
              {fieldError("reason")}
            </div>

            <div className="flex flex-col gap-2.5 lg:gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="contact-message" className="font-semibold">
                  {t("contact.message")}
                </label>
                <span className="text-sm text-text-muted tabular-nums" aria-hidden="true">
                  {values.message.length}/{MESSAGE_MAX}
                </span>
              </div>
              <textarea
                {...fieldProps("message")}
                rows={2}
                maxLength={MESSAGE_MAX}
                required
                placeholder={t("contact.messagePlaceholder")}
                // Arranca con dos renglones y crece mientras se escribe (hasta seis), en los
                // navegadores que lo permiten; en el resto queda en dos y hace scroll.
                className="tm-area min-h-[5.25rem] max-h-[11.5rem] w-full border-outline [field-sizing:content]"
              />
              {fieldError("message")}
            </div>

            {send.isSuccess && (
              <p role="status" className="font-semibold text-success">
                {t("contact.sent")}
              </p>
            )}
            {errorKey && (
              <p role="alert" className="text-danger">
                {t(errorKey)}
              </p>
            )}

            <button
              type="submit"
              disabled={send.isPending}
              className="tm-btn mt-1 min-h-15 bg-mustard text-lg text-ink md:self-start md:px-8 lg:mt-0 lg:min-h-14"
            >
              {send.isPending ? t("contact.sending") : t("contact.submit")}
            </button>
          </form>

          <p className="text-text-muted">
            {t("contact.orEmail")}{" "}
            <a
              href={`mailto:${t("contact.emailAddress")}`}
              className="font-bold text-text underline underline-offset-4 transition-opacity duration-200 hover:opacity-70"
            >
              {t("contact.emailAddress")}
            </a>
          </p>
        </div>

        <ReadingZeli
          mailbox
          className="mr-[10%] hidden w-[min(520px,36vw,calc(100dvh-160px))] shrink-0 lg:block"
        />
      </div>
    </main>
    </div>
  );
}
