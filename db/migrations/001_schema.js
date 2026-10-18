// db/migrations/001_schema.js — esquema completo de Tandem Match (escrito a mano, no generado)
const UP = `
CREATE TABLE languages (
  code varchar(5) PRIMARY KEY,
  name_es text NOT NULL,
  name_en text NOT NULL,
  flag text NOT NULL
);

CREATE TABLE interests (
  id serial PRIMARY KEY,
  key text NOT NULL UNIQUE,
  name_es text NOT NULL,
  name_en text NOT NULL,
  emoji text NOT NULL
);

CREATE TABLE avatar_presets (
  key text PRIMARY KEY,
  label_es text NOT NULL,
  label_en text NOT NULL,
  sort_order integer NOT NULL
);

CREATE TABLE users (
  id bigserial PRIMARY KEY,
  email text NOT NULL,
  password_hash text NOT NULL,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 40),
  birth_date date NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'plus')),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'hidden', 'suspended', 'deleted')),
  email_verified_at timestamptz,
  native_language varchar(5) REFERENCES languages(code),
  learning_language varchar(5) REFERENCES languages(code),
  level text CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  bio text CHECK (char_length(bio) <= 160),
  avatar_preset text REFERENCES avatar_presets(key),
  avatar_path text,
  timezone text NOT NULL DEFAULT 'UTC',
  theme text NOT NULL DEFAULT 'system' CHECK (theme IN ('system', 'light', 'dark')),
  ui_language varchar(5) NOT NULL DEFAULT 'es' CHECK (ui_language IN ('es', 'en')),
  onboarding_completed_at timestamptz,
  placement_completed_at timestamptz,
  last_active_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_languages_differ CHECK (
    native_language IS NULL OR learning_language IS NULL OR native_language <> learning_language
  )
);
CREATE UNIQUE INDEX users_email_lower_idx ON users (lower(email));

CREATE TABLE user_interests (
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  interest_id integer NOT NULL REFERENCES interests(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, interest_id)
);
CREATE INDEX user_interests_interest_idx ON user_interests (interest_id);

CREATE TABLE auth_tokens (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('verify_email', 'reset_password')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "session" (
  "sid" varchar NOT NULL COLLATE "default",
  "sess" json NOT NULL,
  "expire" timestamp(6) NOT NULL,
  CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);
CREATE INDEX "IDX_session_expire" ON "session" ("expire");

CREATE TABLE placement_questions (
  id serial PRIMARY KEY,
  key text NOT NULL UNIQUE,
  language varchar(5) NOT NULL REFERENCES languages(code),
  difficulty integer NOT NULL CHECK (difficulty BETWEEN 1 AND 10),
  prompt text NOT NULL,
  options jsonb NOT NULL,
  correct_index integer NOT NULL CHECK (correct_index BETWEEN 0 AND 3),
  UNIQUE (language, difficulty)
);

CREATE TABLE placement_attempts (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  language varchar(5) NOT NULL REFERENCES languages(code),
  score integer NOT NULL CHECK (score BETWEEN 0 AND 10),
  level text NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE topic_questions (
  id serial PRIMARY KEY,
  key text NOT NULL UNIQUE,
  language varchar(5) NOT NULL REFERENCES languages(code),
  interest_id integer NOT NULL REFERENCES interests(id),
  level text NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  text text NOT NULL
);
CREATE INDEX topic_questions_lookup_idx ON topic_questions (language, level, interest_id);

CREATE TABLE likes (
  from_user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('like', 'pass')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (from_user_id, to_user_id),
  CHECK (from_user_id <> to_user_id)
);
CREATE INDEX likes_to_idx ON likes (to_user_id);

CREATE TABLE matches (
  id bigserial PRIMARY KEY,
  user_a_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  unmatched_at timestamptz,
  CHECK (user_a_id < user_b_id),
  UNIQUE (user_a_id, user_b_id)
);
CREATE INDEX matches_b_idx ON matches (user_b_id);

CREATE TABLE blocks (
  blocker_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
CREATE INDEX blocks_blocked_idx ON blocks (blocked_id);

CREATE TABLE reports (
  id bigserial PRIMARY KEY,
  reporter_id bigint NOT NULL REFERENCES users(id),
  reported_id bigint NOT NULL REFERENCES users(id),
  reason text NOT NULL
    CHECK (reason IN ('spam', 'harassment', 'inappropriate', 'underage', 'other')),
  details text CHECK (char_length(details) <= 500),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  resolution text CHECK (resolution IN ('restored', 'suspended')),
  resolved_by bigint REFERENCES users(id),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (reporter_id <> reported_id)
);
CREATE INDEX reports_status_idx ON reports (status, created_at);

CREATE TABLE tandem_sessions (
  id bigserial PRIMARY KEY,
  match_id bigint NOT NULL REFERENCES matches(id),
  inviter_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invitee_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  first_language varchar(5) NOT NULL REFERENCES languages(code),
  second_language varchar(5) NOT NULL REFERENCES languages(code),
  started_at timestamptz NOT NULL,
  phase_switch_at timestamptz NOT NULL,
  scheduled_end_at timestamptz NOT NULL,
  extended boolean NOT NULL DEFAULT false,
  ended_at timestamptz,
  end_reason text CHECK (end_reason IN ('completed', 'left', 'partner_disconnected')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tandem_sessions_match_idx ON tandem_sessions (match_id, started_at);

CREATE TABLE session_messages (
  id bigserial PRIMARY KEY,
  session_id bigint NOT NULL REFERENCES tandem_sessions(id) ON DELETE CASCADE,
  sender_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('text', 'voice')),
  body text CHECK (char_length(body) BETWEEN 1 AND 1000),
  audio_path text,
  audio_mime text,
  audio_duration_ms integer CHECK (audio_duration_ms BETWEEN 1 AND 60000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((kind = 'text' AND body IS NOT NULL) OR (kind = 'voice' AND audio_path IS NOT NULL))
);
CREATE INDEX session_messages_session_idx ON session_messages (session_id, created_at);

CREATE TABLE session_suggestions (
  id bigserial PRIMARY KEY,
  session_id bigint NOT NULL REFERENCES tandem_sessions(id) ON DELETE CASCADE,
  match_id bigint NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  question_id integer NOT NULL REFERENCES topic_questions(id),
  helper_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX session_suggestions_match_idx ON session_suggestions (match_id, question_id);

CREATE TABLE flashcards (
  id serial PRIMARY KEY,
  key text NOT NULL UNIQUE,
  language varchar(5) NOT NULL REFERENCES languages(code),
  word text NOT NULL,
  translation text NOT NULL,
  example text NOT NULL,
  level text NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced'))
);
CREATE INDEX flashcards_language_idx ON flashcards (language, level, id);

CREATE TABLE flashcard_states (
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id integer NOT NULL REFERENCES flashcards(id) ON DELETE CASCADE,
  ease double precision NOT NULL DEFAULT 2.5,
  interval_days integer NOT NULL DEFAULT 0,
  repetitions integer NOT NULL DEFAULT 0,
  due_at timestamptz NOT NULL,
  introduced_at timestamptz NOT NULL DEFAULT now(),
  last_reviewed_at timestamptz,
  PRIMARY KEY (user_id, card_id)
);
CREATE INDEX flashcard_states_due_idx ON flashcard_states (user_id, due_at);

CREATE TABLE flashcard_reviews (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id integer NOT NULL REFERENCES flashcards(id) ON DELETE CASCADE,
  grade text NOT NULL CHECK (grade IN ('again', 'hard', 'good', 'easy')),
  reviewed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX flashcard_reviews_user_idx ON flashcard_reviews (user_id, reviewed_at);

CREATE TABLE ai_sessions (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  local_day date NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  end_reason text CHECK (end_reason IN ('user', 'time_limit', 'message_limit')),
  user_message_count integer NOT NULL DEFAULT 0,
  input_tokens integer NOT NULL DEFAULT 0,
  output_tokens integer NOT NULL DEFAULT 0
);
CREATE INDEX ai_sessions_user_day_idx ON ai_sessions (user_id, local_day);
CREATE INDEX ai_sessions_started_idx ON ai_sessions (started_at);

CREATE TABLE ai_messages (
  id bigserial PRIMARY KEY,
  ai_session_id bigint NOT NULL REFERENCES ai_sessions(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  input_tokens integer,
  output_tokens integer,
  stop_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_messages_session_idx ON ai_messages (ai_session_id, id);

CREATE TABLE achievements (
  key text PRIMARY KEY,
  name_es text NOT NULL,
  name_en text NOT NULL,
  description_es text NOT NULL,
  description_en text NOT NULL,
  icon text NOT NULL,
  sort_order integer NOT NULL
);

CREATE TABLE user_achievements (
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_key text NOT NULL REFERENCES achievements(key),
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_key)
);

CREATE TABLE activity_days (
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day date NOT NULL,
  reason text NOT NULL CHECK (reason IN ('peer_session', 'ai_session', 'flashcards')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);
`;

const DOWN = `
DROP TABLE IF EXISTS activity_days, user_achievements, achievements, ai_messages, ai_sessions,
  flashcard_reviews, flashcard_states, flashcards, session_suggestions, session_messages,
  tandem_sessions, reports, blocks, matches, likes, topic_questions, placement_attempts,
  placement_questions, "session", auth_tokens, user_interests, users, avatar_presets, interests,
  languages CASCADE;
`;

export async function up(knex) {
  await knex.raw(UP);
}

export async function down(knex) {
  await knex.raw(DOWN);
}
