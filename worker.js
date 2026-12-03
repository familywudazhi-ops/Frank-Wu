/*
  Cloudflare Worker API for Trade Balance Live.
  Bind a D1 database as `DB`, then deploy this Worker beside index.html.
  Keep any AI provider key in Worker secrets; never place it in index.html.
*/

const QUESTIONS = [
  { id: 'q1', correct: 0 }, { id: 'q2', correct: 0 }, { id: 'q3', correct: 2 },
  { id: 'q4', correct: 3 }, { id: 'q5', correct: 0 }, { id: 'q6', correct: 1 },
  { id: 'q7', correct: 2 }, { id: 'q8', correct: 3 },
  { id: 'w11-cost-01', correct: 1 }, { id: 'w11-cost-02', correct: 3 },
  { id: 'w11-cost-03', correct: 0 }, { id: 'w11-cost-04', correct: 1 },
  { id: 'w11-cost-05', correct: 1 }, { id: 'w11-exw-06', correct: 2 },
  { id: 'w11-ddp-07', correct: 0 }, { id: 'w11-compare-08', correct: 3 },
  { id: 'w11-freight-09', correct: 1 }, { id: 'w11-freight-10', correct: 2 },
  { id: 'w12-fob-11', correct: 1 }, { id: 'w12-fas-12', correct: 3 },
  { id: 'w12-compare-13', correct: 0 }, { id: 'w12-fas-14', correct: 0 },
  { id: 'w12-fob-15', correct: 1 },
  { id: 'w13-cfr-01', correct: 0 },
  { id: 'w13-cfr-02', correct: 1 },
  { id: 'w13-cfr-03', correct: 2 },
  { id: 'w13-cfr-04', correct: 1 },
  { id: 'w13-cfr-05', correct: 0 },
  { id: 'w13-cif-06', correct: 2 },
  { id: 'w13-cif-07', correct: 0 },
  { id: 'w13-cif-08', correct: 0 },
  { id: 'w13-cif-09', correct: 1 },
  { id: 'w13-cif-10', correct: 0 },
  { id: 'w13-risk-11', correct: 1 },
  { id: 'w13-risk-12', correct: 1 },
  { id: 'w13-risk-13', correct: 0 },
  { id: 'w13-risk-14', correct: 2 },
  { id: 'w13-risk-15', correct: 1 },
  { id: 'w14-dap-01', correct: 0 },
  { id: 'w14-dap-02', correct: 0 },
  { id: 'w14-dap-03', correct: 1 },
  { id: 'w14-dap-04', correct: 0 },
  { id: 'w14-dap-05', correct: 0 },
  { id: 'w14-dpu-06', correct: 2 },
  { id: 'w14-dpu-07', correct: 1 },
  { id: 'w14-dpu-08', correct: 0 },
  { id: 'w14-dpu-09', correct: 1 },
  { id: 'w14-dpu-10', correct: 2 },
  { id: 'w14-ddp-11', correct: 0 },
  { id: 'w14-ddp-12', correct: 0 },
  { id: 'w14-ddp-13', correct: 0 },
  { id: 'w14-ddp-14', correct: 1 },
  { id: 'w14-ddp-15', correct: 1 },
  { id: 'w16-lc-01', correct: 0 },
  { id: 'w16-lc-02', correct: 1 },
  { id: 'w16-lc-03', correct: 0 },
  { id: 'w16-lc-04', correct: 0 },
  { id: 'w16-lc-05', correct: 1 },
  { id: 'w16-type-06', correct: 0 },
  { id: 'w16-type-07', correct: 0 },
  { id: 'w16-type-08', correct: 0 },
  { id: 'w16-type-09', correct: 0 },
  { id: 'w16-type-10', correct: 0 },
  { id: 'w16-case-11', correct: 0 },
  { id: 'w16-case-12', correct: 1 },
  { id: 'w16-case-13', correct: 3 },
  { id: 'w16-case-14', correct: 2 },
  { id: 'w16-homework', correct: 0 },
  { id: 'q9', correct: 0 },
  { id: 'q10', correct: 0 },
  { id: 'q11', correct: 0 },
  { id: 'q12', correct: 0 },
  { id: 'q13', correct: 0 },
  { id: 'q14', correct: 0 },
  { id: 'q15', correct: 0 },
  { id: 'fx-01', correct: 1 },
  { id: 'fx-02', correct: 2 },
  { id: 'fx-03', correct: 0 },
  { id: 'fx-04', correct: 3 },
  { id: 'fx-05', correct: 1 },
  { id: 'fx-06', correct: 2 },
  { id: 'fx-07', correct: 0 },
  { id: 'fx-08', correct: 2 },
  { id: 'fx-09', correct: 3 },
  { id: 'fx-10', correct: 1 },
  { id: 'fx-11', correct: 2 },
  { id: 'fx-12', correct: 0 },
  { id: 'fx-13', correct: 3 },
  { id: 'fx-14', correct: 1 },
  { id: 'fx-15', correct: 2 }
];

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, X-Session-Owner',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors }
  });
}

function id(prefix = 'id') {
  return `${prefix}_${crypto.randomUUID()}`;
}

function code() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function getSession(env, joinCode) {
  return env.DB.prepare('SELECT * FROM class_sessions WHERE join_code = ?').bind(joinCode).first();
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    const url = new URL(request.url);
    const parts = url.pathname.split('/').filter(Boolean);

    try {
      if (request.method === 'POST' && url.pathname === '/api/session') {
        const body = await request.json();
        let joinCode = code();
        while (await getSession(env, joinCode)) joinCode = code();
        const sessionId = id('session');
        await env.DB.prepare('INSERT INTO class_sessions (id, join_code, teacher_name, language) VALUES (?, ?, ?, ?)')
          .bind(sessionId, joinCode, body.teacherName || '教師', 'zh').run();
        return json({ session: { id: sessionId, code: joinCode, status: 'lobby', questionIndex: 0, language: 'zh' } });
      }

      if (parts[0] === 'api' && parts[1] === 'session' && parts[2]) {
        const joinCode = parts[2].toUpperCase();
        const session = await getSession(env, joinCode);
        if (!session) return json({ error: 'session_not_found' }, 404);

        if (request.method === 'GET' && parts[3] === 'results') {
          if (request.headers.get('X-Session-Owner') !== session.id) {
            return json({ error: 'forbidden' }, 403);
          }

          const [players, attempts] = await Promise.all([
            env.DB.prepare(`
              SELECT id, nickname, total_score, joined_at
              FROM players
              WHERE session_id = ?
              ORDER BY joined_at ASC, id ASC
            `).bind(session.id).all(),
            env.DB.prepare(`
              SELECT attempt.player_id, attempt.question_id, attempt.answer_index,
                     attempt.is_correct, attempt.response_time_ms, attempt.score_awarded
              FROM question_attempts AS attempt
              JOIN (
                SELECT player_id, question_id, MAX(id) AS latest_id
                FROM question_attempts
                WHERE session_id = ?
                GROUP BY player_id, question_id
              ) AS latest ON latest.latest_id = attempt.id
              ORDER BY attempt.player_id, attempt.question_id
            `).bind(session.id).all()
          ]);

          return json({
            session: { code: session.join_code, startedAt: session.started_at },
            players: players.results,
            attempts: attempts.results
          });
        }

        if (request.method === 'POST' && parts[3] === 'join') {
          const body = await request.json();
          const playerId = id('player');
          await env.DB.prepare('INSERT INTO players (id, session_id, nickname) VALUES (?, ?, ?)')
            .bind(playerId, session.id, String(body.nickname || '學生').slice(0, 32)).run();
          return json({ session: { code: session.join_code, status: session.status, questionIndex: session.question_index, language: session.language || 'zh' }, player: { id: playerId, name: body.nickname || '學生' } });
        }

        if (request.method === 'POST' && parts[3] === 'language') {
          const body = await request.json();
          const language = body.language === 'en' ? 'en' : 'zh';
          await env.DB.prepare('UPDATE class_sessions SET language = ? WHERE id = ?').bind(language, session.id).run();
          return json({ ok: true, language });
        }

        if (request.method === 'POST' && parts[3] === 'start') {
          const body = await request.json().catch(() => ({}));
          const requestedIndex = QUESTIONS.findIndex(q => q.id === body.questionId);
          const questionIndex = requestedIndex >= 0 ? requestedIndex : 0;
          await env.DB.prepare("UPDATE class_sessions SET status = 'playing', question_index = ?, started_at = CURRENT_TIMESTAMP WHERE id = ?").bind(questionIndex, session.id).run();
          return json({ ok: true, questionIndex, questionId: QUESTIONS[questionIndex]?.id });
        }

        if (request.method === 'POST' && parts[3] === 'advance') {
          const body = await request.json();
          const nextIndex = QUESTIONS.findIndex(q => q.id === body.questionId);
          if (nextIndex < 0) return json({ error: 'question_not_found' }, 400);
          await env.DB.prepare('UPDATE class_sessions SET question_index = ? WHERE id = ?').bind(nextIndex, session.id).run();
          return json({ ok: true, questionIndex: nextIndex, questionId: QUESTIONS[nextIndex].id });
        }

        if (request.method === 'POST' && parts[3] === 'answer') {
          const body = await request.json();
          const q = QUESTIONS.find(x => x.id === body.questionId);
          if (!q) return json({ error: 'question_not_found' }, 400);
          const isCorrect = Number(body.answer) === q.correct ? 1 : 0;
          const speed = Math.max(0, 20000 - Number(body.responseTimeMs || 0));
          const score = isCorrect ? 1000 + Math.min(300, Math.round(speed / 66.7)) : 0;
          await env.DB.prepare('INSERT INTO question_attempts (session_id, player_id, question_id, answer_index, is_correct, response_time_ms, score_awarded) VALUES (?, ?, ?, ?, ?, ?, ?)')
            .bind(session.id, body.playerId, q.id, Number(body.answer), isCorrect, Number(body.responseTimeMs || 0), score).run();
          await env.DB.prepare('UPDATE players SET total_score = total_score + ? WHERE id = ? AND session_id = ?').bind(score, body.playerId, session.id).run();
          return json({ ok: true, correct: Boolean(isCorrect), score });
        }

        if (request.method === 'GET' && !parts[3]) {
          const players = await env.DB.prepare('SELECT id, nickname, total_score FROM players WHERE session_id = ? ORDER BY total_score DESC LIMIT 100').bind(session.id).all();
          const questionId = QUESTIONS[session.question_index]?.id;
          const responseCounts = [0, 0, 0, 0];
          if (questionId) {
            const responses = await env.DB.prepare(`
              SELECT latest.answer_index, COUNT(*) AS count
              FROM question_attempts AS latest
              WHERE latest.session_id = ? AND latest.question_id = ?
                AND latest.id = (
                  SELECT MAX(previous.id)
                  FROM question_attempts AS previous
                  WHERE previous.session_id = latest.session_id
                    AND previous.player_id = latest.player_id
                    AND previous.question_id = latest.question_id
                )
              GROUP BY latest.answer_index
            `).bind(session.id, questionId).all();
            for (const response of responses.results) {
              const answerIndex = Number(response.answer_index);
              if (answerIndex >= 0 && answerIndex < responseCounts.length) {
                responseCounts[answerIndex] = Number(response.count) || 0;
              }
            }
          }
          return json({ session: { code: session.join_code, status: session.status, questionIndex: session.question_index, questionId, language: session.language || 'zh' }, players: players.results, responseCounts });
        }
      }
      return json({ error: 'not_found' }, 404);
    } catch (error) {
      return json({ error: 'server_error', message: error.message }, 500);
    }
  }
};

