# PracticeAI — Full-Stack EdTech SaaS Platform

PracticeAI converts the Google Stitch UI/UX design into a complete, full-stack Node.js + Express web application while preserving the exact visual design system (`practiceai_design_system.md`).

## Tech Stack

- **Frontend:** HTML5, Tailwind CSS (with exact PracticeAI design tokens), Google Fonts (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono`), Material Symbols Outlined, and modular Vanilla JS (`public/js/`).
- **Backend:** Node.js + Express.js (`src/server.js`, `api/index.js` for Vercel), Helmet security headers, `bcryptjs` password hashing, HMAC-SHA256 signed HTTP-only session cookies.
- **Database:** Dual database adapter (`src/db/database.js`):
  - **PostgreSQL (`pg`)** automatically when `DATABASE_URL` is configured (recommended for Vercel production via Neon, Supabase, or Vercel Postgres).
  - **SQLite (`sql.js`)** out-of-the-box fallback (`./data/practiceai.db` locally, `/tmp/practiceai.db` on Vercel) with automatic schema creation and demo seeding.
- **AI Synthesis & Grading:** Built-in university-level question synthesis and automated grading engine (`src/services/questionGenerator.js`, `src/services/grader.js`), with optional live Gemini (`GEMINI_API_KEY`) or OpenAI (`OPENAI_API_KEY`) support via `.env`.

## Getting Started Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run the application:**
   ```bash
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000).
   - Demo credentials: `maya.lin@stanford.edu` / `practice123` (or click **Continue as Demo Student** on `/login.html`).

3. **Run automated tests:**
   ```bash
   npm test
   ```

## Deploying to Vercel

This repository is preconfigured for Vercel (`vercel.json` + `api/index.js`).

1. Import the GitHub repository in **Vercel Dashboard** (`Add New... -> Project`).
2. Add Environment Variables in Vercel Project Settings:
   - `SESSION_SECRET`: a strong random secret string
   - `DATABASE_URL` *(recommended for permanent data persistence)*: your Neon / Supabase / Vercel Postgres connection string. *(Without `DATABASE_URL`, the app still runs on Vercel using `/tmp/practiceai.db`, though temporary `/tmp` storage resets on cold starts.)*
   - Optional: `GEMINI_API_KEY` or `OPENAI_API_KEY`
3. Click **Deploy**.

## Contributors

- Pruthvi Inamdar – Project collaboration and development.