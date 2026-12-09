const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

// Isolate test database
const testDbPath = path.resolve(__dirname, '../data/test-practiceai.db');
process.env.DB_PATH = testDbPath;
process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test-secret-key';

const { createApp, ensureReady } = require('../src/server');
const { closeDb } = require('../src/db/database');

let server;
let baseUrl;

async function request(urlPath, { method = 'GET', body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const setCookieHeader = res.headers.get('set-cookie');
  const nextCookie = setCookieHeader ? setCookieHeader.split(';')[0] : cookie;
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, cookie: nextCookie };
}

describe('PracticeAI Full-Stack API Integration Tests', () => {
  before(async () => {
    for (const suffix of ['', '-wal', '-shm']) {
      const f = `${testDbPath}${suffix}`;
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
    await ensureReady();
    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await closeDb();
    for (const suffix of ['', '-wal', '-shm']) {
      const f = `${testDbPath}${suffix}`;
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
  });

  it('serves health check and rejects unauthenticated API calls', async () => {
    const health = await request('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    const unauth = await request('/api/dashboard');
    assert.equal(unauth.status, 401);
  });

  it('supports demo login, dashboard stats, and seeded data', async () => {
    const demo = await request('/api/auth/demo', { method: 'POST', body: {} });
    assert.equal(demo.status, 200);
    assert.equal(demo.data.user.email, 'maya.lin@stanford.edu');
    assert.ok(demo.cookie);

    const dash = await request('/api/dashboard', { cookie: demo.cookie });
    assert.equal(dash.status, 200);
    assert.ok(dash.data.stats.sessionsTotal >= 5);
    assert.equal(dash.data.activity.days.length, 7);
    assert.ok(dash.data.quickActions.resumeSet);
  });

  it('supports register, isolate user data, generate, answer, submit/grade, regenerate, and delete', async () => {
    const reg = await request('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Jordan Lee',
        email: 'jordan.lee@mit.edu',
        major: 'B.S. Physics',
        academicYear: 'Senior',
        password: 'securePassword1'
      }
    });
    assert.equal(reg.status, 201);
    const cookie = reg.cookie;

    // New user should start with 0 practice sets (isolated from Maya Lin)
    const emptyList = await request('/api/practice-sets', { cookie });
    assert.equal(emptyList.status, 200);
    assert.equal(emptyList.data.practiceSets.length, 0);

    // Generate 5 mixed questions
    const gen = await request('/api/practice-sets/generate', {
      method: 'POST',
      cookie,
      body: {
        subject: 'Linear Algebra',
        topic: 'Eigenvalues & Diagonalization',
        difficulty: 'Medium',
        questionTypes: ['MCQ', 'True/False', 'Short Answer'],
        questionCount: 5
      }
    });
    assert.equal(gen.status, 201);
    const setId = gen.data.practiceSet.id;
    assert.equal(gen.data.practiceSet.questionCount, 5);
    assert.equal(gen.data.practiceSet.status, 'in_progress');

    // Fetch set; answers must NOT leak before submission
    const loaded = await request(`/api/practice-sets/${setId}`, { cookie });
    assert.equal(loaded.status, 200);
    assert.equal(loaded.data.questions.length, 5);
    assert.equal(loaded.data.questions[0].correctAnswer, undefined);

    // Save progress for first question
    const q0 = loaded.data.questions[0];
    const ans0 = q0.options ? q0.options[0] : 'Eigenvalues sum to trace';
    const prog = await request(`/api/practice-sets/${setId}/progress`, {
      method: 'PATCH',
      cookie,
      body: {
        questionId: q0.id,
        userAnswer: ans0,
        currentQuestionIndex: 1,
        elapsedSeconds: 45
      }
    });
    assert.equal(prog.status, 200);

    // Submit & grade
    const sub = await request(`/api/practice-sets/${setId}/submit`, {
      method: 'POST',
      cookie,
      body: { elapsedSeconds: 90 }
    });
    assert.equal(sub.status, 200);
    assert.equal(sub.data.practiceSet.status, 'completed');
    assert.equal(typeof sub.data.practiceSet.scorePercent, 'number');
    assert.ok(sub.data.questions[0].correctAnswer);
    assert.ok(sub.data.questions[0].aiExplanation);

    // Regenerate
    const regen = await request(`/api/practice-sets/${setId}/regenerate`, {
      method: 'POST',
      cookie,
      body: {}
    });
    assert.equal(regen.status, 201);
    assert.notEqual(regen.data.practiceSet.id, setId);

    // Update settings
    const updSettings = await request('/api/settings', {
      method: 'PUT',
      cookie,
      body: {
        fullName: 'Jordan Lee Jr.',
        email: 'jordan.lee@mit.edu',
        major: 'M.S. Physics',
        academicYear: 'Graduate',
        preferences: {
          autoExplanations: false,
          showProgressBar: true,
          weeklyDigest: true
        }
      }
    });
    assert.equal(updSettings.status, 200);
    assert.equal(updSettings.data.user.academicYear, 'Graduate');
    assert.equal(updSettings.data.user.preferences.autoExplanations, false);

    // Notifications exist & mark-read works
    const notifs = await request('/api/notifications', { cookie });
    assert.equal(notifs.status, 200);
    assert.ok(notifs.data.notifications.length >= 2);
    const mark = await request('/api/notifications/mark-read', { method: 'POST', cookie, body: {} });
    assert.equal(mark.status, 200);

    // Delete set
    const del = await request(`/api/practice-sets/${setId}`, { method: 'DELETE', cookie });
    assert.equal(del.status, 200);
    const afterDel = await request(`/api/practice-sets/${setId}`, { cookie });
    assert.equal(afterDel.status, 404);
  });

  it('serves all frontend HTML routes with auth gate and proper pages', async () => {
    // Unauthenticated request to / redirects to /login.html
    const unauthPage = await fetch(`${baseUrl}/dashboard.html`, { redirect: 'manual' });
    assert.equal(unauthPage.status, 302);
    assert.ok(unauthPage.headers.get('location').startsWith('/login.html'));

    // Authenticated requests serve each distinct page
    const demo = await request('/api/auth/demo', { method: 'POST', body: {} });
    const pages = [
      ['/', 'Dashboard — PracticeAI'],
      ['/dashboard.html', 'Dashboard — PracticeAI'],
      ['/generate-questions.html', 'Generate Questions — PracticeAI'],
      ['/my-practice.html', 'My Practice — PracticeAI'],
      ['/practice.html', 'Practice Session — PracticeAI'],
      ['/results.html', 'Results &amp; Answer Review — PracticeAI'],
      ['/history.html', 'History — PracticeAI'],
      ['/settings.html', 'Settings — PracticeAI'],
      ['/login.html', 'Sign In — PracticeAI']
    ];
    for (const [p, expectedTitle] of pages) {
      const res = await fetch(`${baseUrl}${p}`, {
        headers: { Cookie: demo.cookie }
      });
      assert.equal(res.status, 200, `Expected 200 for ${p}`);
      const html = await res.text();
      assert.ok(html.includes(expectedTitle), `Expected title "${expectedTitle}" in ${p}`);
    }
  });
});
