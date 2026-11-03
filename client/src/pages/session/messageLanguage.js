// Idioma en el que se escribió un mensaje: el de la primera fase hasta el cambio de idioma y el de
// la segunda después (la extensión sigue en la segunda). Sirve para ofrecer "traducir" sólo a quien
// aprende ese idioma: al nativo no le hace falta.
export function messageLanguage(session, message) {
  const switchAt = Date.parse(session.phaseSwitchAt);
  const at = Date.parse(message.createdAt);
  if (Number.isNaN(switchAt) || Number.isNaN(at) || at < switchAt) {
    return session.firstLanguage;
  }
  return session.secondLanguage;
}

export function learnsLanguageOf(session, message, learningLanguage) {
  return (
    Boolean(session && learningLanguage) && messageLanguage(session, message) === learningLanguage
  );
}
