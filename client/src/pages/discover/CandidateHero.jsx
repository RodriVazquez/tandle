import { cardBackground, characterImage } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";
import DecisionButtons from "./DecisionButtons.jsx";
import { cityOf } from "./demoCities.js";

const LEAVE_CLASS = { left: "animate-swipe-left", right: "animate-swipe-right" };

// Tarjeta de la persona en escritorio: el personaje grande asomando desde arriba (o su foto), nombre,
// edad y ciudad abajo a la izquierda, y los botones de pasar y quiero practicar dentro de la tarjeta.
// Sale volando al decidir, igual que CandidateCard (`leaving` / `onLeft`).
export default function CandidateHero({ candidate, leaving = null, onLeft, onPass, onLike }) {
  const { lang } = useI18n();
  const usePhoto = candidate.hasPhoto && candidate.id;
  const city = cityOf(candidate, lang);
  return (
    <article
      data-testid="candidate"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName.startsWith("swipe-")) {
          onLeft?.();
        }
      }}
      className={`tm-card flex h-[clamp(18rem,calc(100dvh-18rem),44rem)] flex-col justify-end p-8 ${cardBackground(
        candidate.avatarPreset,
      )} ${leaving ? `pointer-events-none ${LEAVE_CLASS[leaving]}` : "animate-card-in"}`}
    >
      {usePhoto ? (
        <img
          src={`/api/users/${candidate.id}/avatar`}
          alt={candidate.displayName}
          className="absolute top-8 left-1/2 aspect-[3/4] h-[52%] -translate-x-1/2 rotate-3 rounded-tile border-4 border-cream object-cover shadow-soft"
        />
      ) : (
        <img
          src={characterImage(candidate.avatarPreset)}
          alt=""
          className="pointer-events-none absolute top-[5%] left-1/2 h-[56%] max-w-[86%] -translate-x-1/2 -rotate-3 object-contain"
        />
      )}
      <div className="relative flex flex-col gap-1">
        <h2 className="font-display text-[clamp(40px,3.8vw,60px)] leading-none font-extrabold tracking-tight">
          {candidate.displayName}
          {candidate.age != null && `, ${candidate.age}`}
        </h2>
        {city && <p className="pl-1 text-base font-semibold opacity-75">{city}</p>}
      </div>
      <div className="relative mt-6">
        <DecisionButtons dark onPass={onPass} onLike={onLike} />
      </div>
    </article>
  );
}
