# My Space

**My Space** is a private, focused personal productivity and life-management dashboard built for everyday clarity—and designed especially with **STEM students** in mind.

Instead of drowning you in bloated project-management boards, nested workspaces, or noisy notifications, My Space brings the essentials of student and personal life into one calm, fast, single-owner workspace backed by Supabase PostgreSQL and Row Level Security.

---

## Why My Space Stands Out

- **Built around how STEM students actually work:** Juggle coursework deadlines, lab/project milestones, olympiads and research applications, self-directed technical skills, daily study habits, and quick reflections—all from one screen without switching between five apps.
- **No double-counted project progress:** Project milestones live directly inside the `tasks` table (`is_milestone = true`). Every task and milestone is one distinct row, so project progress percentages are always accurate—and deleting a project safely converts its items into standalone tasks instead of wiping your work.
- **Fair, timezone-safe habit tracking:** Recurring habits (`daily` or `selected_weekdays`) store definitions separately from per-date completion logs (`habit_logs`). Newly created habits never retroactively mark past days as missed, and every date uses your local timezone (`YYYY-MM-DD`) to prevent UTC drift.
- **Applications & opportunities without spreadsheet chaos:** Dedicated tracking for competitions, scholarships, research programs, internships, and fellowships—complete with validated official links, deadlines synced into your planner, next actions, and inline requirements checklists.
- **Lightweight skill tracking (not another LMS):** Track the tools, languages, or topics you're learning with clear objectives, checkable milestones, and curated reference links—no bloated resource databases or forced practice-session timers.
- **Private by default & you own your data:** Public registration is disabled. All 10 PostgreSQL tables enforce explicit privileges (`anon` revoked, `authenticated` DML only) and owner-only Row Level Security with cross-user foreign-key ownership checks. Export everything to JSON or CSV directly from your browser anytime.
- **Calm, intentional design:** Warm off-white light mode (`#F5F4F1`), dark charcoal mode, crisp white cards, and burnt-orange accents (`#F36B16`)—zero gradients, glassmorphism, or distracting clutter.

---

## Features at a Glance

| Section | What You Can Do |
| --- | --- |
| **Today** | Live daily hub with habit progress & quick toggle, today's/overdue tasks, monthly calendar with deadline markers, weekly & monthly goal toggles, upcoming deadlines, active projects, daily reflection, and a built-in Pomodoro timer (start, pause, resume, reset, customizable focus/break durations). |
| **Planner** | Day, Week, and Month views displaying real local task dates, optional times, goals (with inline completion toggle in Day view), project deadlines, and opportunity deadlines. |
| **Habits & Routines** | Morning, evening, and custom routines; daily and selected-weekday recurrence (1 day = weekly, multiple = custom); separate per-date completion logs; 14-day history bars & dot matrix; habit/routine reordering; scoped categories. |
| **Tasks** | Full CRUD with descriptions, due dates, optional times, priorities (`low`/`medium`/`high`), statuses (`todo`/`in_progress`/`done`), scoped categories, optional project links, and derived *Today*, *Upcoming*, *Overdue*, *All active*, and *Completed* views. |
| **Projects & Goals** | Projects with start/deadline dates, status filters, color indicators, notes, inline milestones & tasks, existing-task linking/unlinking, sidebar quick-list, and daily/weekly/monthly goals. |
| **Opportunities** | Competitions, scholarships, research programs, internships, and other opportunities with organization, `http(s)://` URL validation, past-deadline indicators, status tracking, next actions, notes, and inline JSONB requirements checklists. |
| **Learning** | Skill cards with short descriptions, learning objectives, status filters, inline JSONB milestones (driving progress %), and editable resource links. |
| **Notes & Journal** | Unified quick notes and daily journal entries with search, scoped categories, local dates, optional mood check-in (`great`, `good`, `regular`, `low`), and archiving. |
| **Archive** | Unified view of archived records across habits, tasks, projects, goals, opportunities, skills, notes, and categories—restore or permanently delete safely. |
| **Settings** | Display name, account-synced light/dark theme, Pomodoro defaults, timezone, client-side JSON/CSV export, and sign-out. |

---

## Tech Stack

- **Frontend:** React + JavaScript, Vite, React Router, Lucide Icons, Regular CSS (custom properties)
- **Code Quality:** ESLint
- **Backend / Database:** Supabase PostgreSQL (10 core tables + RLS) & Supabase Auth
- **Hosting / Workflow:** GitHub & Vercel (static SPA)

---

## Database Schema (10 Core Tables)

1. `user_settings` — display name, theme, Pomodoro defaults, timezone
2. `categories` — scoped custom categories (`general`, `habit`, `task`, `note`)
3. `habits` — routine definitions & recurrence rules
4. `habit_logs` — per-date completion records (`UNIQUE (habit_id, log_date)`)
5. `projects` — project metadata, status, dates, notes
6. `tasks` — tasks and project milestones (`is_milestone`)
7. `goals` — daily, weekly, and monthly goals
8. `opportunities` — applications & inline `requirements_checklist` (`JSONB`)
9. `skills` — skills & inline `milestones` / `resource_links` (`JSONB`)
10. `notes` — notes & journal entries with optional `mood` check-in

Full schema details, ER diagram, triggers, indexes, and RLS policies live in [docs/DATABASE.md](docs/DATABASE.md). Migrations live in `supabase/migrations/`.

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and add your Supabase project URL and publishable (`anon`) key (never use or commit a `service_role` key):
   ```bash
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_KEY
   ```
3. **Apply database migrations:**
   Run the SQL files in `supabase/migrations/` in order in your Supabase SQL Editor (`0001_initial_schema.sql`, then `0002_revoke_unneeded_authenticated_privileges.sql`). Disable public signups in **Authentication → Providers → Email** and create your private account manually.
4. **Start the dev server:**
   ```bash
   npm run dev
   ```
5. **Lint & build:**
   ```bash
   npm run lint
   npm run build
   ```

---

## Documentation

- [AGENTS.md](AGENTS.md) — project rules & constraints
- [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) — product specification
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — application architecture & folder structure
- [docs/DATABASE.md](docs/DATABASE.md) — complete 10-table schema, ER diagram, & RLS guide
- [docs/ROADMAP.md](docs/ROADMAP.md) — completed milestones (A–G)
