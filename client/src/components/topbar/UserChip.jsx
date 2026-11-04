import { Link } from "react-router";
import { useI18n } from "../../i18n/index.jsx";
import { characterImage } from "../characters.js";

// Persona logueada y su plan (sólo "Free" o "Plus"), a la derecha de la barra. Lleva a Perfil (salvo `locked`, durante el
// primer test de nivel). En tablet sólo el avatar.
// Con personaje se ve el personaje solo, sin marco; con foto propia, la foto en un círculo. En los
// dos casos queda aire entre la imagen y el borde redondeado del botón.
export default function UserChip({ user, locked = false }) {
  const { t } = useI18n();
  const usePhoto = user.hasPhoto && user.id;
  const Chip = locked ? "span" : Link;
  return (
    <Chip
      {...(locked ? {} : { to: "/perfil" })}
      className={`flex h-11 items-center gap-2 rounded-full border border-border bg-raised px-1.5 transition-colors duration-200 ease-out lg:pr-4 ${locked ? "" : "hover:border-outline"}`}
    >
      {usePhoto ? (
        <img
          src={`/api/users/${user.id}/avatar`}
          alt=""
          className="h-8 w-8 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center">
          <img
            src={characterImage(user.avatarPreset)}
            alt=""
            className="max-h-8 max-w-8 object-contain"
          />
        </span>
      )}
      <span className="sr-only lg:not-sr-only lg:flex lg:flex-col lg:leading-tight">
        <span className="font-display font-extrabold">{user.displayName}</span>
        <span className="text-xs font-semibold text-text-muted">
          {t(user.plan === "plus" ? "topbar.plan.plus" : "topbar.plan.free")}
        </span>
      </span>
    </Chip>
  );
}
