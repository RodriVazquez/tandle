// db/migrations/007_contacts.js — las consultas del formulario de Contacto (y los pedidos de Plus,
// que usan el mismo formulario) se guardan además de mandarse por mail. Si quien escribe tenía la
// sesión iniciada queda relacionada con su cuenta (user_id); el admin que la marca como respondida
// queda en answered_by. Mismos límites que valida el servidor (server/contact/routes.js).
const UP = `
CREATE TABLE contacts (
  id bigserial PRIMARY KEY,
  user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 100),
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 1000),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'answered')),
  answered_by bigint REFERENCES users(id) ON DELETE SET NULL,
  answered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((status = 'answered') = (answered_at IS NOT NULL))
);
CREATE INDEX contacts_status_idx ON contacts (status, created_at);
CREATE INDEX contacts_user_idx ON contacts (user_id);
`;

const DOWN = `
DROP TABLE contacts;
`;

export async function up(knex) {
  await knex.raw(UP);
}

export async function down(knex) {
  await knex.raw(DOWN);
}
