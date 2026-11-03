// db/migrations/005_avatar_characters.js — los avatares pasan a llamarse como los ocho personajes de
// Tandle (zeli, ode, vex…) en lugar de los animales viejos (fox, owl, cat…). Cada usuario conserva el
// personaje que ya veía (bear, tiger, frog y whale ya se mostraban como otro personaje). Quien no
// tenía avatar (sólo foto, o ninguno) recibe uno al azar, para que al borrar la foto tenga cuál
// mostrar. El down vuelve a las claves viejas; los avatares sorteados quedan con su equivalente.
const UP = `
INSERT INTO avatar_presets (key, label_es, label_en, sort_order) VALUES
  ('zeli', 'Zeli', 'Zeli', 1),
  ('ode', 'Ode', 'Ode', 2),
  ('vex', 'Vex', 'Vex', 3),
  ('auri', 'Auri', 'Auri', 4),
  ('fenn', 'Fenn', 'Fenn', 5),
  ('rue', 'Rue', 'Rue', 6),
  ('ceri', 'Ceri', 'Ceri', 7),
  ('eden', 'Eden', 'Eden', 8)
ON CONFLICT (key) DO UPDATE
  SET label_es = EXCLUDED.label_es, label_en = EXCLUDED.label_en, sort_order = EXCLUDED.sort_order;

UPDATE users SET avatar_preset = CASE avatar_preset
  WHEN 'fox' THEN 'zeli'
  WHEN 'owl' THEN 'ode'
  WHEN 'cat' THEN 'vex'
  WHEN 'dog' THEN 'auri'
  WHEN 'panda' THEN 'fenn'
  WHEN 'koala' THEN 'rue'
  WHEN 'penguin' THEN 'ceri'
  WHEN 'rabbit' THEN 'eden'
  WHEN 'bear' THEN 'zeli'
  WHEN 'tiger' THEN 'rue'
  WHEN 'frog' THEN 'vex'
  WHEN 'whale' THEN 'fenn'
END
WHERE avatar_preset IN ('fox', 'owl', 'cat', 'dog', 'panda', 'koala', 'penguin', 'rabbit',
  'bear', 'tiger', 'frog', 'whale');

UPDATE users
SET avatar_preset = (ARRAY['zeli', 'ode', 'vex', 'auri', 'fenn', 'rue', 'ceri', 'eden'])
  [1 + floor(random() * 8)::int]
WHERE avatar_preset IS NULL AND status <> 'deleted';

DELETE FROM avatar_presets
WHERE key IN ('fox', 'owl', 'cat', 'dog', 'panda', 'koala', 'penguin', 'rabbit',
  'bear', 'tiger', 'frog', 'whale');
`;

const DOWN = `
INSERT INTO avatar_presets (key, label_es, label_en, sort_order) VALUES
  ('fox', 'Zorro', 'Fox', 1),
  ('owl', 'Búho', 'Owl', 2),
  ('cat', 'Gato', 'Cat', 3),
  ('dog', 'Perro', 'Dog', 4),
  ('panda', 'Panda', 'Panda', 5),
  ('koala', 'Koala', 'Koala', 6),
  ('penguin', 'Pingüino', 'Penguin', 7),
  ('rabbit', 'Conejo', 'Rabbit', 8),
  ('bear', 'Oso', 'Bear', 9),
  ('tiger', 'Tigre', 'Tiger', 10),
  ('frog', 'Rana', 'Frog', 11),
  ('whale', 'Ballena', 'Whale', 12)
ON CONFLICT (key) DO NOTHING;

UPDATE users SET avatar_preset = CASE avatar_preset
  WHEN 'zeli' THEN 'fox'
  WHEN 'ode' THEN 'owl'
  WHEN 'vex' THEN 'cat'
  WHEN 'auri' THEN 'dog'
  WHEN 'fenn' THEN 'panda'
  WHEN 'rue' THEN 'koala'
  WHEN 'ceri' THEN 'penguin'
  WHEN 'eden' THEN 'rabbit'
END
WHERE avatar_preset IN ('zeli', 'ode', 'vex', 'auri', 'fenn', 'rue', 'ceri', 'eden');

DELETE FROM avatar_presets WHERE key IN ('zeli', 'ode', 'vex', 'auri', 'fenn', 'rue', 'ceri', 'eden');
`;

export async function up(knex) {
  await knex.raw(UP);
}

export async function down(knex) {
  await knex.raw(DOWN);
}
