const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20')
    .all(req.user.id);

  const unreadCount = rows.filter((r) => !r.is_read).length;

  res.json({
    unreadCount,
    notifications: rows.map((r) => ({
      id: r.id,
      title: r.title,
      message: r.message,
      link: r.link,
      isRead: Boolean(r.is_read),
      createdAt: r.created_at
    }))
  });
});

router.post('/mark-read', requireAuth, (req, res) => {
  const db = getDb();
  const { id } = req.body || {};

  if (id) {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
      id,
      req.user.id
    );
  } else {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
  }

  res.json({ ok: true });
});

module.exports = router;
