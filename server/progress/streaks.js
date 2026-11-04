import { db } from "../db.js";
import { localDay } from "../lib/time.js";
import { unlock } from "./achievements.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const STREAK_ACHIEVEMENTS = [
  [3, "streak_3"],
  [7, "streak_7"],
];

// "YYYY-MM-DD" → número de día, sin zonas horarias.
function dayNumber(day) {
  const [year, month, date] = day.split("-").map(Number);
  return Date.UTC(year, month - 1, date) / DAY_MS;
}

// days: días locales únicos "YYYY-MM-DD"; today: el día local de hoy.
export function computeStreaks(days, today) {
  const numbers = [...new Set(days.map(dayNumber))].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  let previous = null;
  for (const n of numbers) {
    run = previous !== null && n === previous + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = n;
  }
  const present = new Set(numbers);
  const todayN = dayNumber(today);
  let end = null;
  if (present.has(todayN)) {
    end = todayN;
  } else if (present.has(todayN - 1)) {
    end = todayN - 1;
  }
  let current = 0;
  if (end !== null) {
    while (present.has(end - current)) {
      current += 1;
    }
  }
  return { current, best };
}

// También dice si hoy ya hubo actividad: la racha puede venir hasta ayer y todavía no estar perdida.
export async function streaksOf(userId, timezone, now = new Date()) {
  const days = await db("activity_days").where({ user_id: userId }).pluck("day");
  const today = localDay(now, timezone);
  return { ...computeStreaks(days, today), practicedToday: days.includes(today) };
}

// Marca el día local como activo (una vez por día) y desbloquea los logros de racha.
export async function recordActivity(userId, reason, now = new Date()) {
  const user = await db("users").where({ id: userId }).first("timezone");
  if (!user) {
    return null;
  }
  await db.raw(
    `insert into activity_days (user_id, day, reason) values (?, ?, ?)
     on conflict (user_id, day) do nothing`,
    [userId, localDay(now, user.timezone), reason],
  );
  const streaks = await streaksOf(userId, user.timezone, now);
  for (const [length, key] of STREAK_ACHIEVEMENTS) {
    if (streaks.current >= length) {
      await unlock(userId, key);
    }
  }
  return streaks;
}
