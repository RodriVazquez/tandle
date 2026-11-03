import { cardBackground, characterImage } from "../../components/characters.js";
import IntroAudioPlayer from "../../components/IntroAudioPlayer.jsx";
import SafetyMenu from "../../components/SafetyMenu.jsx";
import { useI18n } from "../../i18n/index.jsx";
import { cityOf } from "../discover/demoCities.js";
import { FriendInterests, FriendLanguages } from "./FriendDetails.jsx";

// Ficha del amigo en tablet y escritorio, en una tarjeta blanca (oscura en modo oscuro): la imagen
// (su personaje o su foto) con "…" arriba a la derecha, el nombre con la edad, la ciudad, los
// intereses, Enseña/Aprende y la presentación a todo el ancho. Entra entera sin bajar: la imagen toma
// el alto que sobra (una foto se recorta centrada en la parte de arriba, donde suele estar la cara) y,
// en pantallas bajas, todo se compacta un poco para que nada quede fuera de la tarjeta.
export default function FriendProfileCard({ friend, catalog, myInterestIds, onFriendshipEnded }) {
  const { lang } = useI18n();
  const name = friend.displayName;
  const city = cityOf(friend, lang);
  return (
    <aside className="flex min-h-0 flex-1 flex-col gap-4 rounded-card bg-raised p-5 shadow-soft lg:p-6 [@media(max-height:760px)]:gap-2.5 [@media(max-height:760px)]:p-4">
      {/* El menú va fuera del recuadro de la imagen (que recorta) para que no se corte al abrirse. */}
      <div className="relative flex min-h-36 flex-1 flex-col [@media(max-height:760px)]:min-h-24">
        <div
          className={`tm-card relative flex min-h-0 flex-1 animate-card-in items-center justify-center overflow-hidden ${cardBackground(friend.avatarPreset)}`}
        >
          {friend.hasPhoto ? (
            <img
              src={`/api/users/${friend.userId}/avatar`}
              alt={name}
              className="absolute inset-0 h-full w-full object-cover object-[50%_25%]"
            />
          ) : (
            <img
              src={characterImage(friend.avatarPreset)}
              alt=""
              className="h-[78%] max-w-[80%] object-contain tm-float-soft-a"
            />
          )}
        </div>
        <div className="absolute top-3 right-3 z-10">
          <SafetyMenu
            onImage
            userId={friend.userId}
            name={name}
            onFriendshipEnded={onFriendshipEnded}
          />
        </div>
      </div>
      <div className="flex flex-col gap-0.5">
        <h1 className="font-display text-[clamp(32px,3vw,46px)] leading-none font-extrabold tracking-tight break-words [@media(max-height:760px)]:text-[32px]">
          {name}
          {friend.age != null && `, ${friend.age}`}
        </h1>
        {city && <p className="font-semibold text-text-muted">{city}</p>}
      </div>
      <FriendInterests friend={friend} catalog={catalog} myInterestIds={myInterestIds} />
      <FriendLanguages
        friend={friend}
        catalog={catalog}
        className="bg-surface px-4 py-3 dark:bg-tile [@media(max-height:760px)]:py-2"
      />
      {friend.introAudioMs && (
        <IntroAudioPlayer
          large
          fullWidth
          userId={friend.userId}
          durationMs={friend.introAudioMs}
          name={name}
        />
      )}
    </aside>
  );
}
