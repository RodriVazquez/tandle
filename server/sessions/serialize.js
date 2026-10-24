// Forma de una sesión y de un mensaje en la API HTTP y en los eventos de socket (blueprint §5).
// Vive en el dominio de sesiones para que las rutas HTTP y el motor realtime la compartan.

export const iso = (value) => (value ? new Date(value).toISOString() : null);

// `phase` y `helperId` los aporta quien llama: el motor desde su estado en memoria, la API HTTP
// calculándolos desde los timestamps.
export function serializeSession(row, { phase, helperId }) {
  return {
    id: row.id,
    matchId: row.match_id,
    inviterId: row.inviter_id,
    inviteeId: row.invitee_id,
    firstLanguage: row.first_language,
    secondLanguage: row.second_language,
    startedAt: iso(row.started_at),
    phaseSwitchAt: iso(row.phase_switch_at),
    scheduledEndAt: iso(row.scheduled_end_at),
    extended: row.extended,
    endedAt: iso(row.ended_at),
    endReason: row.end_reason,
    phase,
    helperId,
  };
}

// `senderName` sólo viene cuando la consulta une el autor (display_name actual).
export function serializeMessage(row) {
  const message = {
    id: row.id,
    sessionId: row.session_id,
    senderId: row.sender_id,
    kind: row.kind,
    body: row.body,
    audioMime: row.audio_mime,
    audioDurationMs: row.audio_duration_ms,
    createdAt: iso(row.created_at),
  };
  if (row.sender_name !== undefined) {
    message.senderName = row.sender_name;
  }
  return message;
}
