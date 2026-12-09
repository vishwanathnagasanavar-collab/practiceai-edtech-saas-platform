const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../db/database');
const { seedDatabase } = require('../db/seed');
const {
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  requireAuth
} = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const major = String(req.body.major || 'Undeclared').trim();
    const academicYear = String(req.body.academicYear || 'Junior').trim();

    if (!fullName || fullName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const db = await getDb();
    const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = bcrypt.hashSync(password, 10);

    await db.run(
      `INSERT INTO users (
        id, full_name, email, password_hash, major, academic_year, avatar_url,
        pref_auto_explanations, pref_show_progress_bar, pref_weekly_digest, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, 0, ?, ?)`,
      [userId, fullName, email, passwordHash, major, academicYear, '', now, now]
    );

    await db.run(
      `INSERT INTO notifications (id, user_id, title, message, link, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?)`,
      [
        crypto.randomUUID(),
        userId,
        'Welcome to PracticeAI',
        'Generate your first custom question set to begin tracking mastery.',
        '/generate-questions.html',
        now
      ]
    );

    const user = await db.get('SELECT * FROM users WHERE id = ?', [userId]);
    setSessionCookie(res, user.id);
    res.status(201).json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const db = await getDb();
    const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    setSessionCookie(res, user.id);
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/demo', async (req, res, next) => {
  try {
    await seedDatabase();
    const db = await getDb();
    let demoUser = await db.get('SELECT * FROM users WHERE email = ?', ['maya.lin@stanford.edu']);
    if (!demoUser) {
      demoUser = await db.get('SELECT * FROM users ORDER BY created_at ASC LIMIT 1');
    }
    if (!demoUser) {
      return res.status(500).json({ error: 'Demo account unavailable.' });
    }

    setSessionCookie(res, demoUser.id);
    res.json({ user: sanitizeUser(demoUser) });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

router.put('/password', requireAuth, async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');

    if (!bcrypt.compareSync(currentPassword, req.user.password_hash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const db = await getDb();
    const newHash = bcrypt.hashSync(newPassword, 10);
    await db.run('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [
      newHash,
      new Date().toISOString(),
      req.user.id
    ]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
