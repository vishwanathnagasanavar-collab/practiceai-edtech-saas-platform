const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const config = require('../config/env');

let dbInstance = null;

/**
 * Returns the singleton SQLite database connection and ensures schema exists.
 */
function getDb() {
  if (dbInstance) return dbInstance;

  const dir = path.dirname(config.dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  dbInstance = new DatabaseSync(config.dbPath);
  dbInstance.exec('PRAGMA journal_mode = WAL;');
  dbInstance.exec('PRAGMA foreign_keys = ON;');

  initSchema(dbInstance);
  return dbInstance;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      major TEXT NOT NULL DEFAULT '',
      academic_year TEXT NOT NULL DEFAULT 'Junior',
      avatar_url TEXT NOT NULL DEFAULT '',
      pref_auto_explanations INTEGER NOT NULL DEFAULT 1,
      pref_show_progress_bar INTEGER NOT NULL DEFAULT 1,
      pref_weekly_digest INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS practice_sets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      subject TEXT NOT NULL,
      topic TEXT NOT NULL,
      difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
      question_types TEXT NOT NULL,
      question_count INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('in_progress', 'completed')),
      current_question_index INTEGER NOT NULL DEFAULT 0,
      elapsed_seconds INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER NOT NULL DEFAULT 0,
      score_percent INTEGER DEFAULT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      completed_at TEXT DEFAULT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_practice_sets_user ON practice_sets(user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      practice_set_id TEXT NOT NULL,
      question_index INTEGER NOT NULL,
      question_type TEXT NOT NULL CHECK (question_type IN ('MCQ', 'Short Answer', 'Long Answer', 'True/False')),
      prompt TEXT NOT NULL,
      options TEXT DEFAULT NULL,
      correct_answer TEXT NOT NULL,
      keywords TEXT DEFAULT NULL,
      ai_explanation TEXT NOT NULL,
      user_answer TEXT DEFAULT NULL,
      is_correct INTEGER DEFAULT NULL,
      answered_at TEXT DEFAULT NULL,
      FOREIGN KEY (practice_set_id) REFERENCES practice_sets(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_questions_set ON questions(practice_set_id, question_index ASC);

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      link TEXT DEFAULT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
  `);
}

function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = { getDb, closeDb };
