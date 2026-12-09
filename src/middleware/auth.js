const crypto = require('crypto');
const config = require('../config/env');
const { getDb } = require('../db/database');

const COOKIE_NAME = 'practiceai_session';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function signPayload(payloadB64) {
  return crypto
    .createHmac('sha256', config.sessionSecret)
    .update(payloadB64)
    .digest('base64url');
}

function createSessionToken(userId) {
  const payload = JSON.stringify({
    uid: userId,
    exp: Date.now() + TOKEN_TTL_MS
  });
  const payloadB64 = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return null;
  }
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function setSessionCookie(res, userId) {
  const token = createSessionToken(userId);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production' || config.isVercel,
    maxAge: TOKEN_TTL_MS,
    path: '/'
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    major: row.major,
    academicYear: row.academic_year,
    avatarUrl: row.avatar_url,
    preferences: {
      autoExplanations: Boolean(row.pref_auto_explanations),
      showProgressBar: Boolean(row.pref_show_progress_bar),
      weeklyDigest: Boolean(row.pref_weekly_digest)
    },
    createdAt: row.created_at
  };
}

async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    const parsed = verifySessionToken(token);
    if (!parsed) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const db = await getDb();
    const user = await db.get('SELECT * FROM users WHERE id = ?', [parsed.uid]);
    if (!user) {
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Session invalid' });
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  COOKIE_NAME,
  createSessionToken,
  verifySessionToken,
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  requireAuth
};
