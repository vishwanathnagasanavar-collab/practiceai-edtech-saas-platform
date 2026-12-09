const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db.all(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );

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
  } catch (err) {
    next(err);
  }
});

router.post('/mark-read', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const { id } = req.body || {};

    if (id) {
      await db.run('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [
        id,
        req.user.id
      ]);
    } else {
      await db.run('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
