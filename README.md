# Crystal People (Lite)

A monthly performance check-in tool for **Crystal Group**, built with **React (JavaScript, Vite)**, **Node.js + Express**, **Supabase (Postgres)**, and **Google Gemini Free API**.

## Folder Structure

```text
Crystal Group-Assignment/
├── client/                  # React (JavaScript, Vite, Tailwind CSS)
│   ├── index.html           # Google Fonts (Plus Jakarta Sans, Inter) & Material Symbols
│   ├── vite.config.js       # Proxies /api -> http://localhost:4000
│   └── src/
│       ├── api.js           # Fetch wrappers for /api/employees, /api/reviews, /api/coach, /api/summary, /api/team-report
│       ├── data.js          # Helpers only (overall score calculation, month formatting)
│       ├── storage.js       # Local acknowledgements + goals (prototype state)
│       ├── App.jsx          # Role-based router + sidebar + dark mode
│       └── components/
│           ├── CrystalLogo.jsx
│           ├── Icon.jsx
│           ├── MonthPicker.jsx
│           ├── LoginView.jsx
│           ├── ManagerDashboard.jsx
│           ├── EmployeeDashboard.jsx
│           ├── Analytics.jsx
│           ├── ExtraViews.jsx
│           ├── TeamDirectory.jsx
│           └── EmployeeGoals.jsx
├── server/                  # Node.js + Express Backend
│   ├── index.js             # REST API + static dist serving (all data from Supabase)
│   ├── supabase.js          # Supabase client initialization
│   └── ai.js                # Gemini/Mistral AI calls + resilient fallbacks
├── supabase/
│   └── schema.sql           # Postgres tables + RLS + unique(employee_id, month) + 20 employees, manager, 6 months of reviews
├── .env.example
├── package.json             # Root scripts: install:all, dev, build, start
├── README.md
└── TECHNICAL_DOCUMENT.md
```

## Setup Steps

1. **Install dependencies**
   ```bash
   npm run install:all
   ```

2. **Configure Supabase**
   - Create a free project at [supabase.com](https://supabase.com).
   - Open **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql) to create `employees`, `reviews` (with `unique(employee_id, month)`), and seed 20 employees + sample history.

3. **Configure Environment Variables**
   Create `server/.env` (or `.env` in root when running via `npm start`) based on `.env.example`:
   ```env
   PORT=4000
   CLIENT_ORIGIN=http://localhost:5173
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_ANON_KEY=your-supabase-anon-key
   GEMINI_API_KEY=your-google-ai-studio-gemini-api-key
   ```

4. **Run Locally**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend: `http://localhost:4000`

5. **Production Build**
   ```bash
   npm run build
   npm start
   ```

---

## One-Page Technical Doc Outline

### 1. Problem & Goal
Crystal Group needs a lightweight internal check-in tool for a 20-person operations team where managers score Output Quality, Attendance, and Teamwork monthly (1-5) with written feedback, and employees view their history in a clean timeline.

### 2. System Architecture
- **Frontend**: React SPA (Vite + Tailwind CSS) with role-based views (`LoginView`, `ManagerDashboard`, `EmployeeDashboard`).
- **Backend**: Node.js + Express REST API isolating the Gemini API key on the server and enforcing duplicate-review protection (`409 Conflict` + DB `unique(employee_id, month)`).
- **Database**: Supabase Postgres with `employees(id, name, email, role)` and `reviews(id, employee_id, month, output_quality, attendance, teamwork, comment, created_at)`.

### 3. Meaningful AI Integration (Gemini Free API)
- **Comment Coach (`POST /api/coach`)**: Audits draft comments against the 3 numeric scores, flags vague or biased wording (`issues`), warns on score-tone mismatches (`consistency_warning`), and suggests an `improved_comment`.
- **Growth Summary (`POST /api/summary`)**: Analyzes an employee's last 6 reviews to surface `summary`, `improving_areas`, `declining_areas`, and 2 concrete `goals` for next month.
- **Fault Tolerance**: If Gemini fails or is unconfigured, the Express backend returns a structured fallback and the review submission form remains unblocked.

### 4. Future Improvements
1. Replace hardcoded login accounts with Supabase Auth + Row-Level Security (RLS) policies.
2. Add scheduled monthly check-in reminders and cross-hub calibration analytics.
3. Support manager-approved edits/audit logs while preserving historical snapshots.
