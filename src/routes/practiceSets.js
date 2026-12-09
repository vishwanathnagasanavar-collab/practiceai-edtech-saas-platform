const crypto = require('crypto');
const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const { generateQuestions } = require('../services/questionGenerator');
const { gradeQuestion } = require('../services/grader');

const router = express.Router();

const ALLOWED_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);
const ALLOWED_TYPES = new Set(['MCQ', 'Short Answer', 'Long Answer', 'True/False']);

function serializeSet(row) {
  let questionTypes = ['MCQ'];
  try {
    questionTypes = JSON.parse(row.question_types);
  } catch {
    questionTypes = ['MCQ'];
  }
  return {
    id: row.id,
    subject: row.subject,
    topic: row.topic,
    difficulty: row.difficulty,
    questionTypes,
    questionCount: Number(row.question_count),
    status: row.status,
    currentQuestionIndex: Number(row.current_question_index),
    elapsedSeconds: Number(row.elapsed_seconds),
    correctCount: Number(row.correct_count),
    scorePercent: row.score_percent === null ? null : Number(row.score_percent),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at
  };
}

function serializeQuestion(q, includeAnswers) {
  let options = null;
  if (q.options) {
    try {
      options = JSON.parse(q.options);
    } catch {
      options = null;
    }
  }
  const base = {
    id: q.id,
    questionIndex: Number(q.question_index),
    questionType: q.question_type,
    prompt: q.prompt,
    options,
    userAnswer: q.user_answer
  };
  if (includeAnswers) {
    base.correctAnswer = q.correct_answer;
    base.aiExplanation = q.ai_explanation;
    base.isCorrect = q.is_correct === null ? null : Boolean(q.is_correct);
  }
  return base;
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const search = String(req.query.search || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim();
    const difficulty = String(req.query.difficulty || '').trim();

    let sql = 'SELECT * FROM practice_sets WHERE user_id = ?';
    const params = [req.user.id];

    if (status === 'in_progress' || status === 'completed') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (ALLOWED_DIFFICULTIES.has(difficulty)) {
      sql += ' AND difficulty = ?';
      params.push(difficulty);
    }
    if (search) {
      sql += ' AND (LOWER(subject) LIKE ? OR LOWER(topic) LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY COALESCE(completed_at, created_at) DESC, created_at DESC';

    const rows = await db.all(sql, params);
    res.json({ practiceSets: rows.map(serializeSet) });
  } catch (err) {
    next(err);
  }
});

router.post('/generate', requireAuth, async (req, res) => {
  try {
    const subject = String(req.body.subject || '').trim();
    const topic = String(req.body.topic || '').trim();
    const difficulty = ALLOWED_DIFFICULTIES.has(req.body.difficulty) ? req.body.difficulty : 'Medium';
    const rawTypes = Array.isArray(req.body.questionTypes) ? req.body.questionTypes : ['MCQ'];
    const questionTypes = rawTypes.filter((t) => ALLOWED_TYPES.has(t));
    const questionCount = Math.min(Math.max(Number(req.body.questionCount) || 10, 1), 30);

    if (!subject) {
      return res.status(400).json({ error: 'Subject is required.' });
    }
    if (!topic) {
      return res.status(400).json({ error: 'Topic is required.' });
    }
    if (questionTypes.length === 0) {
      return res.status(400).json({ error: 'Select at least one question type.' });
    }

    const generated = await generateQuestions({
      subject,
      topic,
      difficulty,
      questionTypes,
      count: questionCount
    });

    const db = await getDb();
    const setId = crypto.randomUUID();
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO practice_sets (
        id, user_id, subject, topic, difficulty, question_types, question_count,
        status, current_question_index, elapsed_seconds, correct_count, score_percent,
        created_at, updated_at, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'in_progress', 0, 0, 0, NULL, ?, ?, NULL)`,
      [
        setId,
        req.user.id,
        subject,
        topic,
        difficulty,
        JSON.stringify(questionTypes),
        generated.length,
        now,
        now
      ]
    );

    const insertQSql = `
      INSERT INTO questions (
        id, practice_set_id, question_index, question_type, prompt, options,
        correct_answer, keywords, ai_explanation, user_answer, is_correct, answered_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL)
    `;

    for (const q of generated) {
      await db.run(insertQSql, [
        q.id,
        setId,
        q.question_index,
        q.question_type,
        q.prompt,
        q.options ? JSON.stringify(q.options) : null,
        q.correct_answer,
        q.keywords ? JSON.stringify(q.keywords) : null,
        q.ai_explanation
      ]);
    }

    const created = await db.get('SELECT * FROM practice_sets WHERE id = ?', [setId]);
    res.status(201).json({ practiceSet: serializeSet(created) });
  } catch (err) {
    console.error('Error generating practice set:', err);
    res.status(500).json({ error: 'Failed to generate practice questions.' });
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const setRow = await db.get('SELECT * FROM practice_sets WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id
    ]);

    if (!setRow) {
      return res.status(404).json({ error: 'Practice set not found.' });
    }

    const questionRows = await db.all(
      'SELECT * FROM questions WHERE practice_set_id = ? ORDER BY question_index ASC',
      [setRow.id]
    );

    const includeAnswers = setRow.status === 'completed';

    res.json({
      practiceSet: serializeSet(setRow),
      questions: questionRows.map((q) => serializeQuestion(q, includeAnswers))
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/progress', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const setRow = await db.get('SELECT * FROM practice_sets WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id
    ]);

    if (!setRow) {
      return res.status(404).json({ error: 'Practice set not found.' });
    }
    if (setRow.status === 'completed') {
      return res.status(400).json({ error: 'Cannot modify a completed practice session.' });
    }

    const now = new Date().toISOString();
    const { questionId, userAnswer, currentQuestionIndex, elapsedSeconds } = req.body;

    if (questionId !== undefined) {
      const qRow = await db.get('SELECT id FROM questions WHERE id = ? AND practice_set_id = ?', [
        questionId,
        setRow.id
      ]);
      if (!qRow) {
        return res.status(404).json({ error: 'Question not found in this practice set.' });
      }

      const answerStr = userAnswer === null || userAnswer === undefined ? null : String(userAnswer);
      await db.run('UPDATE questions SET user_answer = ?, answered_at = ? WHERE id = ?', [
        answerStr,
        answerStr && answerStr.trim() ? now : null,
        questionId
      ]);
    }

    const nextIndex =
      typeof currentQuestionIndex === 'number' &&
      currentQuestionIndex >= 0 &&
      currentQuestionIndex < Number(setRow.question_count)
        ? currentQuestionIndex
        : Number(setRow.current_question_index);

    const nextElapsed =
      typeof elapsedSeconds === 'number' && elapsedSeconds >= Number(setRow.elapsed_seconds)
        ? Math.floor(elapsedSeconds)
        : Number(setRow.elapsed_seconds);

    await db.run(
      `UPDATE practice_sets
       SET current_question_index = ?, elapsed_seconds = ?, updated_at = ?
       WHERE id = ?`,
      [nextIndex, nextElapsed, now, setRow.id]
    );

    res.json({ ok: true, currentQuestionIndex: nextIndex, elapsedSeconds: nextElapsed });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/submit', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const setRow = await db.get('SELECT * FROM practice_sets WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id
    ]);

    if (!setRow) {
      return res.status(404).json({ error: 'Practice set not found.' });
    }

    const now = new Date().toISOString();

    if (req.body && req.body.answers && typeof req.body.answers === 'object') {
      const updateAnsSql =
        'UPDATE questions SET user_answer = ?, answered_at = COALESCE(answered_at, ?) WHERE id = ? AND practice_set_id = ?';
      for (const [qId, ans] of Object.entries(req.body.answers)) {
        if (ans !== undefined && ans !== null) {
          await db.run(updateAnsSql, [String(ans), now, qId, setRow.id]);
        }
      }
    }

    const finalElapsed =
      typeof req.body?.elapsedSeconds === 'number' &&
      req.body.elapsedSeconds >= Number(setRow.elapsed_seconds)
        ? Math.floor(req.body.elapsedSeconds)
        : Math.max(Number(setRow.elapsed_seconds), 30);

    const questions = await db.all(
      'SELECT * FROM questions WHERE practice_set_id = ? ORDER BY question_index ASC',
      [setRow.id]
    );

    let correctCount = 0;
    for (const q of questions) {
      const { isCorrect } = gradeQuestion(q);
      if (isCorrect) correctCount += 1;
      await db.run('UPDATE questions SET is_correct = ? WHERE id = ?', [isCorrect ? 1 : 0, q.id]);
    }

    const scorePercent =
      questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

    await db.run(
      `UPDATE practice_sets
       SET status = 'completed',
           elapsed_seconds = ?,
           correct_count = ?,
           score_percent = ?,
           completed_at = COALESCE(completed_at, ?),
           updated_at = ?
       WHERE id = ?`,
      [finalElapsed, correctCount, scorePercent, now, now, setRow.id]
    );

    const misses = Math.max(0, questions.length - correctCount);
    await db.run(
      `INSERT INTO notifications (id, user_id, title, message, link, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?)`,
      [
        crypto.randomUUID(),
        req.user.id,
        `Session Graded: ${setRow.subject}`,
        `You scored ${scorePercent}% (${correctCount} / ${questions.length}). ${misses > 0 ? `Review ${misses} missed explanation${misses === 1 ? '' : 's'}.` : 'Perfect score!'}`,
        `/results.html?id=${setRow.id}`,
        now
      ]
    );

    const updatedSet = await db.get('SELECT * FROM practice_sets WHERE id = ?', [setRow.id]);
    const gradedQuestions = await db.all(
      'SELECT * FROM questions WHERE practice_set_id = ? ORDER BY question_index ASC',
      [setRow.id]
    );

    res.json({
      practiceSet: serializeSet(updatedSet),
      questions: gradedQuestions.map((q) => serializeQuestion(q, true))
    });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/regenerate', requireAuth, async (req, res) => {
  try {
    const db = await getDb();
    const source = await db.get('SELECT * FROM practice_sets WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id
    ]);

    if (!source) {
      return res.status(404).json({ error: 'Source practice set not found.' });
    }

    let questionTypes = ['MCQ'];
    try {
      questionTypes = JSON.parse(source.question_types);
    } catch {
      questionTypes = ['MCQ'];
    }

    const generated = await generateQuestions({
      subject: source.subject,
      topic: source.topic,
      difficulty: source.difficulty,
      questionTypes,
      count: Number(source.question_count)
    });

    const newSetId = crypto.randomUUID();
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO practice_sets (
        id, user_id, subject, topic, difficulty, question_types, question_count,
        status, current_question_index, elapsed_seconds, correct_count, score_percent,
        created_at, updated_at, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'in_progress', 0, 0, 0, NULL, ?, ?, NULL)`,
      [
        newSetId,
        req.user.id,
        source.subject,
        source.topic,
        source.difficulty,
        JSON.stringify(questionTypes),
        generated.length,
        now,
        now
      ]
    );

    const insertQSql = `
      INSERT INTO questions (
        id, practice_set_id, question_index, question_type, prompt, options,
        correct_answer, keywords, ai_explanation, user_answer, is_correct, answered_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL)
    `;

    for (const q of generated) {
      await db.run(insertQSql, [
        q.id,
        newSetId,
        q.question_index,
        q.question_type,
        q.prompt,
        q.options ? JSON.stringify(q.options) : null,
        q.correct_answer,
        q.keywords ? JSON.stringify(q.keywords) : null,
        q.ai_explanation
      ]);
    }

    const created = await db.get('SELECT * FROM practice_sets WHERE id = ?', [newSetId]);
    res.status(201).json({ practiceSet: serializeSet(created) });
  } catch (err) {
    console.error('Error regenerating set:', err);
    res.status(500).json({ error: 'Failed to regenerate question set.' });
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const info = await db.run('DELETE FROM practice_sets WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id
    ]);

    if (info.changes === 0) {
      return res.status(404).json({ error: 'Practice set not found.' });
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
