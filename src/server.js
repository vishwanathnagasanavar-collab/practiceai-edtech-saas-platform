const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const config = require('./config/env');
const { getDb } = require('./db/database');
const { seedDatabase } = require('./db/seed');
const { COOKIE_NAME, verifySessionToken } = require('./middleware/auth');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const practiceSetsRoutes = require('./routes/practiceSets');
const settingsRoutes = require('./routes/settings');
const notificationsRoutes = require('./routes/notifications');

let initPromise = null;

async function ensureReady() {
  if (!initPromise) {
    initPromise = (async () => {
      await getDb();
      await seedDatabase();
    })();
  }
  return initPromise;
}

function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Ensure DB schema & initial seed before handling requests (serverless-safe)
  app.use(async (req, res, next) => {
    try {
      await ensureReady();
      next();
    } catch (err) {
      next(err);
    }
  });

  // API routes
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      database: config.databaseUrl ? 'postgres' : 'sqlite',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/practice-sets', practiceSetsRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/notifications', notificationsRoutes);

  // Clean page routes (server-side session check for protected views)
  const publicDir = path.resolve(__dirname, '../public');
  const protectedPages = {
    '/': 'dashboard.html',
    '/dashboard': 'dashboard.html',
    '/dashboard.html': 'dashboard.html',
    '/generate-questions': 'generate-questions.html',
    '/generate-questions.html': 'generate-questions.html',
    '/my-practice': 'my-practice.html',
    '/my-practice.html': 'my-practice.html',
    '/practice': 'practice.html',
    '/practice.html': 'practice.html',
    '/results': 'results.html',
    '/results.html': 'results.html',
    '/history': 'history.html',
    '/history.html': 'history.html',
    '/settings': 'settings.html',
    '/settings.html': 'settings.html'
  };

  for (const [routePath, fileName] of Object.entries(protectedPages)) {
    app.get(routePath, (req, res) => {
      const token = req.cookies?.[COOKIE_NAME];
      const session = verifySessionToken(token);
      if (!session) {
        return res.redirect(`/login.html?next=${encodeURIComponent(req.originalUrl)}`);
      }
      res.sendFile(path.join(publicDir, fileName));
    });
  }

  app.get('/login', (req, res) => {
    res.sendFile(path.join(publicDir, 'login.html'));
  });

  app.use(express.static(publicDir));

  // 404 handler for API routes
  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Global error handler
  app.use((err, req, res, next) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

const app = createApp();

if (require.main === module) {
  ensureReady()
    .then(() => {
      app.listen(config.port, () => {
        console.log(`PracticeAI server running at http://localhost:${config.port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start PracticeAI server:', err);
      process.exit(1);
    });
}

app.createApp = createApp;
app.ensureReady = ensureReady;

module.exports = app;
