// De dónde es cada persona de la demo. El servidor todavía no guarda ciudad: esto es sólo para
// mostrarle al equipo cómo se ve. Si el candidato trae `city`, se usa esa.
const DEMO_CITIES = {
  Lucía: { es: "Buenos Aires, Argentina", en: "Buenos Aires, Argentina" },
  Mateo: { es: "Ciudad de México, México", en: "Mexico City, Mexico" },
  Valentina: { es: "Madrid, España", en: "Madrid, Spain" },
  Emma: { es: "Nueva York, Estados Unidos", en: "New York, USA" },
  Jack: { es: "Londres, Reino Unido", en: "London, UK" },
  Olivia: { es: "Sídney, Australia", en: "Sydney, Australia" },
};

export function cityOf(candidate, lang) {
  return candidate.city ?? DEMO_CITIES[candidate.displayName]?.[lang] ?? null;
}

// Intereses de cada persona de la demo (por clave del catálogo), los mismos que les pone
// scripts/seed-demo.js. El servidor todavía no manda los intereses de un amigo: esto es sólo para
// mostrar cómo se ve su ficha. Si trae `interestIds`, se usan esos.
const DEMO_INTERESTS = {
  Lucía: ["music", "travel", "food", "movies"],
  Mateo: ["sports", "technology", "gaming", "music"],
  Valentina: ["books", "art", "travel", "science"],
  Emma: ["music", "food", "travel", "nature"],
  Jack: ["gaming", "technology", "sports", "movies"],
  Olivia: ["books", "art", "science", "fashion"],
};

export function interestsOf(person, catalog) {
  if (Array.isArray(person.interestIds)) {
    return catalog.interests.filter((item) => person.interestIds.includes(item.id));
  }
  const keys = DEMO_INTERESTS[person.displayName] ?? [];
  return keys.map((key) => catalog.interests.find((item) => item.key === key)).filter(Boolean);
}
