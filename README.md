# PracticeAI — Full-Stack EdTech SaaS Platform

PracticeAI converts the Google Stitch UI/UX design into a complete, full-stack Node.js + Express + SQLite web application while preserving the exact visual design system (`practiceai_design_system.md`).

## Tech Stack

- **Frontend:** HTML5, Tailwind CSS (with exact PracticeAI design tokens), Google Fonts (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono`), Material Symbols Outlined, and modular Vanilla JS (`public/js/`).
- **Backend:** Node.js (>= 22.5) + Express.js, Helmet security headers, `bcryptjs` password hashing, HMAC-SHA256 signed HTTP-only session cookies.
- **Database:** SQLite via Node's built-in `node:sqlite` (`DatabaseSync`) stored in `data/practiceai.db` with WAL mode, foreign keys, and automatic initial seeding.
- **AI Synthesis & Grading:** Built-in university-level question synthesis and automated grading engine (`src/services/questionGenerator.js`, `src/services/grader.js`), with optional live Gemini (`GEMINI_API_KEY`) or OpenAI (`OPENAI_API_KEY`) support via `.env`.

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment (optional — `.env` is already preconfigured for local use):**
   Copy `.env.example` to `.env` if needed and set a strong `SESSION_SECRET` for production.

3. **Run the application:**
   ```bash
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000).

   - Demo credentials: `maya.lin@stanford.edu` / `practice123` (or click **Continue as Demo Student** on `/login.html`).

4. **Run automated tests:**
   ```bash
   npm test
   ```

## Production Deployment

1. Set `NODE_ENV=production` and a strong random `SESSION_SECRET` in your hosting environment variables.
2. Ensure persistent storage is mounted for `DB_PATH` (default `./data/practiceai.db`).
3. Start the server with `npm start` behind HTTPS (e.g., Render, Railway, Fly.io, or Nginx reverse proxy).
