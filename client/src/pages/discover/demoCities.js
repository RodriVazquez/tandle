// De dónde es cada persona de la demo. El servidor todavía no guarda ciudad: esto es sólo para
// mostrarle al equipo cómo se ve. Si el candidato trae `city`, se usa esa.
const DEMO_CITIES = {
  Lucía: { es: "Madrid, España", en: "Madrid, Spain" },
  Mateo: { es: "Ciudad de México, México", en: "Mexico City, Mexico" },
  Valentina: { es: "Buenos Aires, Argentina", en: "Buenos Aires, Argentina" },
  Emma: { es: "Mánchester, Reino Unido", en: "Manchester, UK" },
  Jack: { es: "Chicago, Estados Unidos", en: "Chicago, USA" },
  Olivia: { es: "Sídney, Australia", en: "Sydney, Australia" },
};

export function cityOf(candidate, lang) {
  return candidate.city ?? DEMO_CITIES[candidate.displayName]?.[lang] ?? null;
}
