import auri from "../assets/personajes/auri.svg";
import ceri from "../assets/personajes/ceri.svg";
import eden from "../assets/personajes/eden.svg";
import fenn from "../assets/personajes/fenn.svg";
import ode from "../assets/personajes/ode.svg";
import rue from "../assets/personajes/rue.svg";
import vex from "../assets/personajes/vex.svg";
import zeli from "../assets/personajes/zeli.svg";

// Los ocho personajes de Tandle (SVG vectoriales con fondo transparente). La clave es la misma que
// guarda la base en users.avatar_preset (catálogo avatar_presets, migración 005).
export const CHARACTERS = { zeli, auri, ceri, fenn, vex, rue, ode, eden };

// Los ocho avatares en el orden del selector.
export const AVATAR_KEYS = ["zeli", "ode", "vex", "auri", "fenn", "rue", "ceri", "eden"];

// Color pastel de la tarjeta grande de cada personaje (contrasta con el color del personaje).
const CARD_BG = {
  zeli: "bg-sky",
  auri: "bg-mustard",
  ceri: "bg-sky",
  fenn: "bg-mustard",
  vex: "bg-lilac",
  rue: "bg-sage",
  ode: "bg-lilac",
  eden: "bg-sky",
};

// Personaje de un avatar; uno desconocido (o ninguno) se ve como Zeli.
export function characterOf(preset) {
  return Object.hasOwn(CHARACTERS, preset ?? "") ? preset : "zeli";
}

export function characterImage(preset) {
  return CHARACTERS[characterOf(preset)];
}

export function cardBackground(preset) {
  return CARD_BG[characterOf(preset)];
}

// Clave de i18n con el nombre del personaje (p. ej. "avatar.zeli").
export function avatarNameKey(preset) {
  return `avatar.${characterOf(preset)}`;
}
