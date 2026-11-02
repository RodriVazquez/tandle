// db/migrations/003_intro_audio.js — audio de presentación opcional en el perfil (hasta 30 s)
const UP = `
ALTER TABLE users
  ADD COLUMN intro_audio_path text,
  ADD COLUMN intro_audio_mime text,
  ADD COLUMN intro_audio_duration_ms integer
    CHECK (intro_audio_duration_ms BETWEEN 1 AND 30000);
`;

const DOWN = `
ALTER TABLE users
  DROP COLUMN IF EXISTS intro_audio_duration_ms,
  DROP COLUMN IF EXISTS intro_audio_mime,
  DROP COLUMN IF EXISTS intro_audio_path;
`;

export async function up(knex) {
  await knex.raw(UP);
}

export async function down(knex) {
  await knex.raw(DOWN);
}
