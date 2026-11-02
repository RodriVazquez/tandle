// db/migrations/004_ai_usage.js — uso de IA dentro de las sesiones tándem (traducciones y
// sugerencias contextuales): una fila por pedido que salió bien, para los cupos y para medir tokens.
// No guarda el texto traducido ni la conversación.
const UP = `
CREATE TABLE ai_usage (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id bigint REFERENCES tandem_sessions(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('translation', 'suggestion')),
  local_day date NOT NULL,
  input_tokens integer NOT NULL DEFAULT 0,
  output_tokens integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_usage_user_day_idx ON ai_usage (user_id, kind, local_day);
CREATE INDEX ai_usage_created_idx ON ai_usage (kind, created_at);
CREATE INDEX ai_usage_session_idx ON ai_usage (session_id, user_id, kind);
`;

const DOWN = `
DROP TABLE IF EXISTS ai_usage;
`;

export async function up(knex) {
  await knex.raw(UP);
}

export async function down(knex) {
  await knex.raw(DOWN);
}
