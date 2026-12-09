const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth, sanitizeUser } = require('../middleware/auth');

const router = express.Router();

const VALID_YEARS = new Set(['Freshman', 'Sophomore', 'Junior', 'Senior', 'Graduate']);

router.get('/', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

router.put('/', requireAuth, async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const major = String(req.body.major || '').trim();
    const academicYear = VALID_YEARS.has(req.body.academicYear)
      ? req.body.academicYear
      : req.user.academic_year;
    const avatarUrl =
      req.body.avatarUrl !== undefined ? String(req.body.avatarUrl).trim() : req.user.avatar_url;

    if (!fullName || fullName.length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid university email.' });
    }

    const db = await getDb();
    const conflict = await db.get('SELECT id FROM users WHERE email = ? AND id != ?', [
      email,
      req.user.id
    ]);
    if (conflict) {
      return res.status(409).json({ error: 'That email is already registered to another user.' });
    }

    const prefs = req.body.preferences || {};
    const autoExplanations =
      prefs.autoExplanations !== undefined
        ? (prefs.autoExplanations ? 1 : 0)
        : req.user.pref_auto_explanations;
    const showProgressBar =
      prefs.showProgressBar !== undefined
        ? (prefs.showProgressBar ? 1 : 0)
        : req.user.pref_show_progress_bar;
    const weeklyDigest =
      prefs.weeklyDigest !== undefined
        ? (prefs.weeklyDigest ? 1 : 0)
        : req.user.pref_weekly_digest;

    const now = new Date().toISOString();
    await db.run(
      `UPDATE users
       SET full_name = ?, email = ?, major = ?, academic_year = ?, avatar_url = ?,
           pref_auto_explanations = ?, pref_show_progress_bar = ?, pref_weekly_digest = ?, updated_at = ?
       WHERE id = ?`,
      [
        fullName,
        email,
        major,
        academicYear,
        avatarUrl,
        autoExplanations,
        showProgressBar,
        weeklyDigest,
        now,
        req.user.id
      ]
    );

    const updated = await db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
