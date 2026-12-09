const os = require('os');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const isVercel = Boolean(process.env.VERCEL);
const defaultDbPath = isVercel
  ? path.join(os.tmpdir(), 'practiceai.db')
  : path.resolve(__dirname, '../../data/practiceai.db');

module.exports = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isVercel,
  sessionSecret: process.env.SESSION_SECRET || 'practiceai-dev-secret-change-in-production',
  databaseUrl: process.env.DATABASE_URL || '',
  dbPath: process.env.DB_PATH ? path.resolve(__dirname, '../../', process.env.DB_PATH) : defaultDbPath,
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
};
