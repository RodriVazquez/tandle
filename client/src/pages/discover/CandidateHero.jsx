import { cardBackground, characterImage } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";
import DecisionButtons from "./DecisionButtons.jsx";
import { cityOf } from "./demoCities.js";

const LEAVE_CLASS = { left: "animate-swipe-left", right: "animate-swipe-right" };

// Tarjeta de la persona en escritorio y tablet, en formato selfie (vertical 3:4, por si sube su foto),
// con el alto de su lugar en la grilla: el personaje grande asomando desde arriba (o su foto), nombre,
// edad y ciudad abajo a la izquierda, y los botones de pasar y quiero practicar dentro de la tarjeta.
// Sale volando al decidir (`leaving` / `onLeft`).
// `mobile`: formato de selfie (vertical 3:4), con tope de alto para que los botones de abajo se vean
// sin bajar; sin los botones adentro
// (en celular van centrados debajo de la tarjeta). `testId`: null cuando lo lleva el contenedor.
export default function CandidateHero({
  candidate,
  leaving = null,
  onLeft,
  onPass,
  onLike,
  mobile = false,
  testId = "candidate",
}) {
  const { lang } = useI18n();
  const usePhoto = candidate.hasPhoto && candidate.id;
  const city = cityOf(candidate, lang);
  return (
    <article
      data-testid={testId ?? undefined}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName.startsWith("swipe-")) {
          onLeft?.();
        }
      }}
      className={`tm-card flex flex-col justify-end ${
        mobile
          ? "aspect-[3/4] max-h-[calc(100dvh-15.5rem)] min-h-72 p-6"
          : "aspect-[3/4] w-[min(30rem,46vw)] p-7 lg:h-full lg:w-auto lg:max-w-[30rem] lg:p-8"
      } ${cardBackground(
        candidate.avatarPreset,
      )} ${leaving ? `pointer-events-none ${LEAVE_CLASS[leaving]}` : "animate-card-in"}`}
    >
      {usePhoto ? (
        // Foto propia: llena toda la tarjeta (formato selfie), con un degradé oscuro abajo para que el
        // nombre se lea encima.
        <>
          <img
            src={`/api/users/${candidate.id}/avatar`}
            alt={candidate.displayName}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-ink/80 via-ink/35 to-transparent"
          />
        </>
      ) : (
        <img
          src={characterImage(candidate.avatarPreset)}
          alt=""
          className={`pointer-events-none absolute left-1/2 max-w-[86%] -translate-x-1/2 -rotate-3 object-contain ${
            mobile ? "top-[7%] h-[58%]" : "top-[5%] h-[56%]"
          }`}
        />
      )}
      <div className={`relative flex flex-col gap-1 ${usePhoto ? "text-cream" : ""}`}>
        <h2
          className={`font-display leading-none font-extrabold tracking-tight ${
            mobile ? "text-[clamp(34px,10vw,44px)]" : "text-[clamp(40px,3.8vw,60px)]"
          }`}
        >
          {candidate.displayName}
          {candidate.age != null && `, ${candidate.age}`}
        </h2>
        {city && <p className="pl-1 text-base font-semibold opacity-75">{city}</p>}
      </div>
      {!mobile && (
        <div className="relative mt-6">
          <DecisionButtons dark onPass={onPass} onLike={onLike} />
        </div>
      )}
    </article>
  );
}
