import { db } from "../db.js";

// Banco de preguntas sembradas (db/content/topic-questions.json): respaldo de las sugerencias
// contextuales cuando no hay IA o falla. Antes vivía en server/realtime/suggestions.js.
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
