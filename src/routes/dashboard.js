const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function formatDayShort(date) {
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

function toLocalDateKey(isoOrDate) {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const userId = req.user.id;

    const sets = await db.all(
      'SELECT * FROM practice_sets WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );

    const completedSets = sets.filter((s) => s.status === 'completed');
    const inProgressSets = sets.filter((s) => s.status === 'in_progress');

    const answeredRow = await db.get(
      `SELECT COUNT(*) AS cnt
       FROM questions q
       JOIN practice_sets ps ON ps.id = q.practice_set_id
       WHERE ps.user_id = ? AND q.user_answer IS NOT NULL AND TRIM(q.user_answer) != ''`,
      [userId]
    );

    const questionsPractised = Number(answeredRow ? answeredRow.cnt : 0);
    const sessionsTotal = sets.length;

    const todayKey = toLocalDateKey(new Date());
    const sessionsToday = sets.filter((s) => toLocalDateKey(s.created_at) === todayKey).length;

    const averageScore =
      completedSets.length > 0
        ? Math.round(
            completedSets.reduce((acc, s) => acc + (Number(s.score_percent) || 0), 0) /
              completedSets.length
          )
        : 0;

    let scoreTrend = '+0.0%';
    if (completedSets.length >= 2) {
      const latest = Number(completedSets[0].score_percent) || 0;
      const prevAvg =
        completedSets.slice(1).reduce((acc, s) => acc + (Number(s.score_percent) || 0), 0) /
        (completedSets.length - 1);
      const diff = (latest - prevAvg).toFixed(1);
      scoreTrend = `${Number(diff) >= 0 ? '+' : ''}${diff}%`;
    }

    const distinctTopics = new Set(sets.map((s) => s.topic.trim().toLowerCase())).size;
    const distinctSubjects = new Set(sets.map((s) => s.subject.trim().toLowerCase())).size;

    const answeredRows = await db.all(
      `SELECT q.answered_at
       FROM questions q
       JOIN practice_sets ps ON ps.id = q.practice_set_id
       WHERE ps.user_id = ? AND q.answered_at IS NOT NULL`,
      [userId]
    );

    const dayCounts = {};
    for (const row of answeredRows) {
      const key = toLocalDateKey(row.answered_at);
      dayCounts[key] = (dayCounts[key] || 0) + 1;
    }

    const activityDays = [];
    const now = new Date();
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      const key = toLocalDateKey(d);
      activityDays.push({
        date: key,
        label: formatDayShort(d),
        count: dayCounts[key] || 0
      });
    }

    const maxDayCount = Math.max(1, ...activityDays.map((d) => d.count));
    const weeklyTotal = activityDays.reduce((sum, d) => sum + d.count, 0);

    const activity = activityDays.map((d) => ({
      ...d,
      heightPercent: d.count === 0 ? 8 : Math.max(18, Math.round((d.count / maxDayCount) * 95))
    }));

    let prevWeekTotal = 0;
    for (let offset = 13; offset >= 7; offset--) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      prevWeekTotal += dayCounts[toLocalDateKey(d)] || 0;
    }
    const weeklyGrowth =
      prevWeekTotal > 0
        ? Math.round(((weeklyTotal - prevWeekTotal) / prevWeekTotal) * 100)
        : weeklyTotal > 0
          ? 100
          : 0;

    const recentSessions = sets.slice(0, 5).map((s) => ({
      id: s.id,
      subject: s.subject,
      topic: s.topic,
      difficulty: s.difficulty,
      questionCount: Number(s.question_count),
      status: s.status,
      scorePercent: s.score_percent === null ? null : Number(s.score_percent),
      correctCount: Number(s.correct_count),
      createdAt: s.created_at,
      completedAt: s.completed_at
    }));

    const resumeSet = inProgressSets[0]
      ? {
          id: inProgressSets[0].id,
          subject: inProgressSets[0].subject,
          topic: inProgressSets[0].topic,
          currentQuestionNumber: Math.min(
            Number(inProgressSets[0].current_question_index) + 1,
            Number(inProgressSets[0].question_count)
          ),
          questionCount: Number(inProgressSets[0].question_count)
        }
      : null;

    const latestCompleted = completedSets[0]
      ? {
          id: completedSets[0].id,
          subject: completedSets[0].subject,
          missesCount: Math.max(
            0,
            Number(completedSets[0].question_count) - Number(completedSets[0].correct_count)
          )
        }
      : null;

    res.json({
      stats: {
        questionsPractised,
        weeklyGrowthBadge: `${weeklyGrowth >= 0 ? '+' : ''}${weeklyGrowth}% week`,
        sessionsTotal,
        sessionsToday,
        averageScore,
        scoreTrend,
        topicsCovered: distinctTopics,
        subjectsCount: distinctSubjects
      },
      activity: {
        weeklyTotal,
        days: activity
      },
      recentSessions,
      quickActions: {
        resumeSet,
        latestCompleted
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
