const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const { Pool } = require('pg');
const config = require('../config/env');

let adapterPromise = null;
let activeAdapter = null;

function convertPlaceholders(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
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
  )`,
  `CREATE TABLE IF NOT EXISTS practice_sets (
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
  )`,
  `CREATE INDEX IF NOT EXISTS idx_practice_sets_user ON practice_sets(user_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS questions (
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
  )`,
  `CREATE INDEX IF NOT EXISTS idx_questions_set ON questions(practice_set_id, question_index ASC)`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link TEXT DEFAULT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC)`
];

async function createPostgresAdapter() {
  const needsSsl =
    config.nodeEnv === 'production' ||
    /sslmode=require|neon\.tech|supabase|vercel-storage|render\.com/i.test(config.databaseUrl);

  const pool = new Pool({
    connectionString: config.databaseUrl,
    ssl: needsSsl ? { rejectUnauthorized: false } : false
  });

  const adapter = {
    kind: 'postgres',
    async get(sql, params = []) {
      const res = await pool.query(convertPlaceholders(sql), params);
      return res.rows[0];
    },
    async all(sql, params = []) {
      const res = await pool.query(convertPlaceholders(sql), params);
      return res.rows;
    },
    async run(sql, params = []) {
      const res = await pool.query(convertPlaceholders(sql), params);
      return { changes: res.rowCount || 0 };
    },
    async exec(sql) {
      await pool.query(sql);
    },
    async close() {
      await pool.end();
    }
  };

  for (const stmt of SCHEMA_STATEMENTS) {
    await adapter.exec(stmt);
  }

  return adapter;
}

async function createSqliteAdapter() {
  const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm');
  const SQL = await initSqlJs({
    locateFile: () => wasmPath
  });

  const dir = path.dirname(config.dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const fileExists = fs.existsSync(config.dbPath);
  const fileBuf = fileExists ? fs.readFileSync(config.dbPath) : null;
  const sqlDb = fileBuf ? new SQL.Database(fileBuf) : new SQL.Database();
  sqlDb.run('PRAGMA foreign_keys = ON;');

  function persist() {
    const data = sqlDb.export();
    fs.writeFileSync(config.dbPath, Buffer.from(data));
  }

  const adapter = {
    kind: 'sqlite',
    async get(sql, params = []) {
      const stmt = sqlDb.prepare(sql);
      try {
        stmt.bind(params);
        if (stmt.step()) {
          return stmt.getAsObject();
        }
        return undefined;
      } finally {
        stmt.free();
      }
    },
    async all(sql, params = []) {
      const stmt = sqlDb.prepare(sql);
      const rows = [];
      try {
        stmt.bind(params);
        while (stmt.step()) {
          rows.push(stmt.getAsObject());
        }
        return rows;
      } finally {
        stmt.free();
      }
    },
    async run(sql, params = []) {
      sqlDb.run(sql, params);
      const changes = sqlDb.getRowsModified();
      persist();
      return { changes };
    },
    async exec(sql) {
      sqlDb.exec(sql);
      persist();
    },
    async close() {
      persist();
      sqlDb.close();
    }
  };

  for (const stmt of SCHEMA_STATEMENTS) {
    sqlDb.run(stmt);
  }
  persist();

  return adapter;
}

async function getDb() {
  if (activeAdapter) return activeAdapter;
  if (!adapterPromise) {
    adapterPromise = (async () => {
      activeAdapter = config.databaseUrl
        ? await createPostgresAdapter()
        : await createSqliteAdapter();
      return activeAdapter;
    })();
  }
  return adapterPromise;
}

async function closeDb() {
  if (activeAdapter) {
    await activeAdapter.close();
    activeAdapter = null;
    adapterPromise = null;
  }
}

module.exports = { getDb, closeDb };
