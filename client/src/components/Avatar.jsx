import { characterImage } from "./characters.js";

// Avatar: el personaje (o la foto propia) dentro de un cuadrado redondeado.
// `frame`: "tile" (fondo suave, para listas) o "raised" (marco blanco con sombra violeta, perfil).
const SIZES = {
  sm: { box: "h-11 w-11 rounded-xl", img: "w-9" },
  md: { box: "h-14 w-14 rounded-2xl", img: "w-11" },
  lg: { box: "h-17 w-17 rounded-tile", img: "w-14" },
  xl: { box: "h-23 w-23 rounded-3xl", img: "w-18" },
  // xl que en pantallas bajas (short) pasa a lg: el perfil de escritorio entra sin scroll.
  xlFit: {
    box: "h-23 w-23 rounded-3xl short:h-17 short:w-17 short:rounded-tile",
    img: "w-18 short:w-14",
  },
  zoom: { box: "h-72 w-72 rounded-card", img: "w-56" },
};

const FRAMES = {
  tile: "bg-tile border border-pill-border",
  raised: "bg-raised border-2 border-frame-border shadow-frame",
};

// `decorative` oculta la imagen a lectores de pantalla cuando el control que la contiene ya tiene nombre.
export default function Avatar({
  preset,
  hasPhoto,
  userId,
  label,
  size = "md",
  frame = "tile",
  decorative = false,
}) {
  const { box, img } = SIZES[size] ?? SIZES.md;
  const usePhoto = hasPhoto && userId;
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden ${box} ${FRAMES[frame] ?? FRAMES.tile}`}
    >
      <img
        src={usePhoto ? `/api/users/${userId}/avatar` : characterImage(preset)}
        alt={decorative ? "" : label}
        className={usePhoto ? "h-full w-full object-cover" : `${img} h-auto`}
      />
    </span>
  );
}
