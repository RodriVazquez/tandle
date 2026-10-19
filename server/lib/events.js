import { EventEmitter } from "node:events";

// Bus de eventos de dominio. Los módulos emiten acá y `server/progress/` y `server/realtime/io.js`
// se suscriben: ningún dominio importa a otro para avisarle algo. Payloads en el blueprint §5.
export const events = new EventEmitter();
events.setMaxListeners(50);

export const EVENTS = {
  PLACEMENT_COMPLETED: "placement.completed",
  MATCH_CREATED: "match.created",
  SESSION_ENDED: "session.ended",
  FLASHCARD_REVIEWED: "flashcard.reviewed",
  AI_SESSION_ENDED: "ai.session.ended",
  USER_STATUS_CHANGED: "user.status.changed",
  ACHIEVEMENT_UNLOCKED: "achievement.unlocked",
};
