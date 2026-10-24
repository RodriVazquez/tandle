// db/migrations/002_video_calls.js — videollamadas (sólo metadatos) y motivo de reporte nuevo
const UP = `
CREATE TABLE video_calls (
  id bigserial PRIMARY KEY,
  session_id bigint NOT NULL REFERENCES tandem_sessions(id) ON DELETE CASCADE,
  proposer_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'ended', 'rejected', 'expired', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  ended_at timestamptz,
  end_reason text
    CHECK (end_reason IN ('hangup', 'session_ended', 'reported', 'disconnected', 'failed'))
);
CREATE INDEX video_calls_session_idx ON video_calls (session_id, created_at);
CREATE UNIQUE INDEX video_calls_one_open_per_session ON video_calls (session_id)
  WHERE status IN ('pending', 'active');

ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_reason_check;
ALTER TABLE reports ADD CONSTRAINT reports_reason_check CHECK (
  reason IN ('spam', 'harassment', 'inappropriate', 'underage', 'other', 'recorded_without_consent')
);
`;

const DOWN = `
DROP TABLE IF EXISTS video_calls;
ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_reason_check;
ALTER TABLE reports ADD CONSTRAINT reports_reason_check CHECK (
  reason IN ('spam', 'harassment', 'inappropriate', 'underage', 'other')
);
`;

export async function up(knex) {
  await knex.raw(UP);
}

export async function down(knex) {
  await knex.raw(DOWN);
}
