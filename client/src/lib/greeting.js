// Saludo de la viñeta de la portada en el idioma del sistema del usuario (los de la landing). Se
// escriben en su propio idioma, sin traducir, como los nombres de idioma en Preferencias. `lang`
// ayuda al navegador a elegir la tipografía de cada escritura. Cada saludo lleva la exclamación
// como se escribe en su idioma: ¡…! en español, espacio fino antes de ! en francés y ！ de ancho
// completo en chino y japonés.
const GREETINGS = {
  es: "¡Hola!",
  en: "Hello!",
  fr: "Bonjour !",
  zh: "你好！",
  it: "Ciao!",
  pt: "Olá!",
  de: "Hallo!",
  ko: "안녕!",
  sv: "Hej!",
  ja: "こんにちは！",
};

const FALLBACK = "en";

// Recorre los idiomas preferidos del sistema en orden y devuelve el primero que tiene saludo.
export function systemGreeting() {
  const preferred =
    typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language]);
  for (const tag of preferred) {
    const lang = String(tag ?? "")
      .toLowerCase()
      .split("-")[0];
    if (GREETINGS[lang]) {
      return { text: GREETINGS[lang], lang };
    }
  }
  return { text: GREETINGS[FALLBACK], lang: FALLBACK };
}
