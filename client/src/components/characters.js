import auri from "../assets/personajes/auri.svg";
import ceri from "../assets/personajes/ceri.svg";
import eden from "../assets/personajes/eden.svg";
import fenn from "../assets/personajes/fenn.svg";
import ode from "../assets/personajes/ode.svg";
import rue from "../assets/personajes/rue.svg";
import vex from "../assets/personajes/vex.svg";
import zeli from "../assets/personajes/zeli.svg";

// Los ocho personajes de Tandle (SVG vectoriales con fondo transparente).
export const CHARACTERS = { zeli, auri, ceri, fenn, vex, rue, ode, eden };

// Código del catálogo del servidor → personaje. Los cuatro últimos códigos ya no se ofrecen en el
// selector; si alguien los tenía, se ve uno de los ocho.
const PRESET_CHARACTER = {
  fox: "zeli",
  owl: "ode",
  cat: "vex",
  dog: "auri",
  panda: "fenn",
  koala: "rue",
  penguin: "ceri",
  rabbit: "eden",
  bear: "zeli",
  tiger: "rue",
  frog: "vex",
  whale: "fenn",
};

// Los ocho códigos que se muestran en el selector de avatar, en orden.
export const AVATAR_KEYS = ["fox", "owl", "cat", "dog", "panda", "koala", "penguin", "rabbit"];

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

export function characterOf(preset) {
  return PRESET_CHARACTER[preset] ?? "zeli";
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
