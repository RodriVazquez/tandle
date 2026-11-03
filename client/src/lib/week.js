const LOCALES = { es: "es-AR", en: "en-US" };

// La semana actual de lunes a domingo, con la inicial de cada día según el idioma. `daysAgo` es
// cuántos días pasaron hasta hoy (negativo para los días que todavía no llegaron). La usan la
// ventanita de la racha y la tarjeta de racha de Practicar.
export function currentWeek(lang) {
  const format = new Intl.DateTimeFormat(LOCALES[lang], { weekday: "narrow" });
  const today = new Date();
  const todayIndex = (today.getDay() + 6) % 7; // lunes = 0 … domingo = 6
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(today);
    day.setDate(today.getDate() - todayIndex + i);
    const daysAgo = todayIndex - i;
    return { key: day.toDateString(), label: format.format(day), daysAgo };
  });
}

export const FLAME =
  "M12.5 2C13 5.5 18 8 18 14a6 6 0 0 1-12 0c0-2.2 1-3.8 2.2-5 .3 1.5 1 2.3 2 2.6C9.8 8 10.8 4.5 12.5 2z";
