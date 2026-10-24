import { db } from "../db.js";

// Consulta literal del blueprint (paso 29). Los intereses compartidos se calculan en SQL con
// `intersect`: knex expande los arrays de bindings en listas, así que nunca se pasan como binding.
// Primero las preguntas que el par nunca usó (en orden aleatorio); agotadas, la de uso más viejo.
const SHARED_SQL = `
select q.id, q.text, q.level, i.key as interest_key, max(s.created_at) as last_used_at
from topic_questions q
join interests i on i.id = q.interest_id
left join session_suggestions s on s.question_id = q.id and s.match_id = :matchId
where q.language = :language
  and q.level = :level
  and q.interest_id in (
    select interest_id from user_interests where user_id = :helperId
    intersect
    select interest_id from user_interests where user_id = :learnerId
  )
group by q.id, i.key
order by max(s.created_at) asc nulls first, random()
limit 1
`;

// Respaldo 1: el par ya no comparte intereses → los intereses del aprendiz.
const LEARNER_SQL = `
select q.id, q.text, q.level, i.key as interest_key, max(s.created_at) as last_used_at
from topic_questions q
join interests i on i.id = q.interest_id
left join session_suggestions s on s.question_id = q.id and s.match_id = :matchId
where q.language = :language
  and q.level = :level
  and q.interest_id in (select interest_id from user_interests where user_id = :learnerId)
group by q.id, i.key
order by max(s.created_at) asc nulls first, random()
limit 1
`;

// Respaldo 2: tampoco hay → cualquier pregunta de ese idioma y nivel.
const ANY_SQL = `
select q.id, q.text, q.level, i.key as interest_key, max(s.created_at) as last_used_at
from topic_questions q
join interests i on i.id = q.interest_id
left join session_suggestions s on s.question_id = q.id and s.match_id = :matchId
where q.language = :language
  and q.level = :level
group by q.id, i.key
order by max(s.created_at) asc nulls first, random()
limit 1
`;

export async function pickQuestion({ matchId, language, level, helperId, learnerId }) {
  const attempts = [
    [SHARED_SQL, { matchId, language, level, helperId, learnerId }],
    [LEARNER_SQL, { matchId, language, level, learnerId }],
    [ANY_SQL, { matchId, language, level }],
  ];
  for (const [sql, bindings] of attempts) {
    const result = await db.raw(sql, bindings);
    if (result.rows.length > 0) {
      return result.rows[0];
    }
  }
  return null;
}

// Sugiere una pregunta al nativo del idioma activo (el helper), nunca a la sala de la sesión.
// `engineSession` es el estado en memoria del motor; devuelve la pregunta o null.
export async function suggest(engineSession, io) {
  const { id: sessionId, row, phase, helperId, participants } = engineSession;
  const learnerId = participants.find((userId) => userId !== helperId);
  if (!helperId || !learnerId) {
    return null;
  }
  const language = phase === 1 ? row.first_language : row.second_language;
  const learner = await db("users").where({ id: learnerId }).first("level");
  const question = await pickQuestion({
    matchId: row.match_id,
    language,
    level: learner?.level ?? "beginner",
    helperId,
    learnerId,
  });
  if (!question) {
    return null;
  }
  await db("session_suggestions").insert({
    session_id: sessionId,
    match_id: row.match_id,
    question_id: question.id,
    helper_id: helperId,
  });
  io.to(`user:${helperId}`).emit("session:suggestion", {
    sessionId,
    question: {
      id: question.id,
      text: question.text,
      interestKey: question.interest_key,
      level: question.level,
    },
    language,
  });
  return question;
}
