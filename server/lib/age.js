// Años cumplidos a la fecha UTC de hoy; birth_date llega como "YYYY-MM-DD".
export function ageFrom(birthDate, today = new Date()) {
  const [year, month, day] = birthDate.split("-").map(Number);
  let age = today.getUTCFullYear() - year;
  const currentMonth = today.getUTCMonth() + 1;
  if (currentMonth < month || (currentMonth === month && today.getUTCDate() < day)) {
    age -= 1;
  }
  return age;
}
