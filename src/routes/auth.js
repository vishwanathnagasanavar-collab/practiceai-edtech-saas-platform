const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../db/database');
const { DEFAULT_AVATAR_URL, seedDatabase } = require('../db/seed');
const {
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  requireAuth
} = require('../middleware/auth');

const router = express.Router();

router.post('/register', (req, res) => {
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

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const userId = crypto.randomUUID();
  const now = new Date().toISOString();
  const passwordHash = bcrypt.hashSync(password, 10);

  db.prepare(`
    INSERT INTO users (
      id, full_name, email, password_hash, major, academic_year, avatar_url,
      pref_auto_explanations, pref_show_progress_bar, pref_weekly_digest, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, 0, ?, ?)
  `).run(userId, fullName, email, passwordHash, major, academicYear, '', now, now);

  db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, link, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, 0, ?)
  `).run(
    crypto.randomUUID(),
    userId,
    'Welcome to PracticeAI',
    'Generate your first custom question set to begin tracking mastery.',
    '/generate-questions.html',
    now
  );

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  setSessionCookie(res, user.id);
  res.status(201).json({ user: sanitizeUser(user) });
});

router.post('/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  setSessionCookie(res, user.id);
  res.json({ user: sanitizeUser(user) });
});

router.post('/demo', (req, res) => {
  seedDatabase();
  const db = getDb();
  let demoUser = db.prepare('SELECT * FROM users WHERE email = ?').get('maya.lin@stanford.edu');
  if (!demoUser) {
    demoUser = db.prepare('SELECT * FROM users ORDER BY created_at ASC LIMIT 1').get();
  }
  if (!demoUser) {
    return res.status(500).json({ error: 'Demo account unavailable.' });
  }

  setSessionCookie(res, demoUser.id);
  res.json({ user: sanitizeUser(demoUser) });
});

router.post('/logout', (req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

router.put('/password', requireAuth, (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');

  if (!bcrypt.compareSync(currentPassword, req.user.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }

  const db = getDb();
  const newHash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
    newHash,
    new Date().toISOString(),
    req.user.id
  );
  res.json({ ok: true });
});

module.exports = router;
