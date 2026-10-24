import { config } from "../config.js";

// SM-2 simplificado: cuatro botones que mapean a la calidad q de SM-2.
export const GRADE_QUALITY = { again: 1, hard: 3, good: 4, easy: 5 };

const MIN_EASE = 1.3;
const DAY_MS = 24 * 60 * 60 * 1000;

export const newCardState = () => ({
  ease: config.flashcards.initialEase,
  intervalDays: 0,
  repetitions: 0,
});

// state = { ease, intervalDays, repetitions } → próximo estado y su vencimiento.
export function review(state, grade, now = new Date()) {
  const q = GRADE_QUALITY[grade];
  const miss = 5 - q;
  const ease = Math.max(MIN_EASE, state.ease + 0.1 - miss * (0.08 + miss * 0.02));
  let repetitions;
  let intervalDays;
  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions = state.repetitions + 1;
    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(state.intervalDays * ease);
    }
  }
  const dueAt = new Date(now.getTime() + intervalDays * DAY_MS);
  return { ease, intervalDays, repetitions, dueAt };
}
