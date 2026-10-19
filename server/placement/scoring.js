export const PLACEMENT_QUESTION_COUNT = 10;

// 0–4 aciertos: beginner; 5–7: intermediate; 8–10: advanced.
export function levelForScore(score) {
  if (score >= 8) {
    return "advanced";
  }
  if (score >= 5) {
    return "intermediate";
  }
  return "beginner";
}
