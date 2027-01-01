# MY SPACE — DEVELOPMENT ROADMAP

Each milestone is small, testable, and aligned with `docs/PRODUCT_SPEC.md`, `docs/DATABASE.md`, and `AGENTS.md`. Work proceeds **one milestone at a time** on a feature branch; ESLint, production build, browser checks, console errors, and screenshots are verified before closing each milestone.

---

## Completed Foundation
- **Architecture & Spec:** Reviewed requirements, standardized `design-references/dashboard-reference.png`, locked React + JavaScript + Vite + Regular CSS + ESLint stack.
- **Dashboard App Shell & Polish:** Permanent desktop sidebar, responsive tablet/mobile drawer, light/dark themes with pre-paint persistence, all 10 routes + `/login` shell, clean empty states (no milestone badges or dev jargon), interactive `MonthlyCalendarCard` with actual local dates and month navigation.

---

## Next Up: Database Foundation & Authentication *(Awaiting Schema Approval)*
- Install `@supabase/supabase-js` only.
- Commit `supabase/migrations/0001_initial_schema.sql` (10 core tables, constraints, triggers, indexes, RLS policies + cross-user FK checks) and synthetic `supabase/seed.sql`.
- Add `src/lib/supabase.js`, `src/hooks/useAuth.js`, `src/components/layout/ProtectedRoute.jsx`.
- Wire real sign-in on `LoginPage.jsx`, sign-out on `SettingsPage.jsx`, and lazy `user_settings` upsert on first login.
- Test auth flows and RLS isolation (once Supabase project credentials are placed in `.env.local`).

---

## Milestone A — Habits & Routines
- Build `src/services/habits.js` and `src/services/categories.js` (scoped category CRUD reusable across sections).
- Create, edit, delete, and archive habits; custom habit categories (`habit` / `general`).
- Morning, evening, and custom routines; daily, selected-weekday, and custom recurrence.
- Separate `habit_logs` records per date (no duplicate habit definitions).
- Complete/uncomplete habits, view historical completion records and previous days' progress, reorder habits and routines (`sort_order`).

## Milestone B — Tasks & Planner
- Build `src/services/tasks.js`.
- Tasks CRUD with descriptions, local due dates, optional times, priorities, categories, completion status, and optional project link.
- Derived *Today*, *Upcoming*, *Overdue*, and *Completed* views.
- Daily, weekly, and monthly Planner views displaying actual task dates, goals, milestones, and deadlines.

## Milestone C — Projects & Goals
- Build `src/services/projects.js` and `src/services/goals.js`.
- Projects CRUD (start date, deadline, description, status, color dot, inline notes, archive).
- Project tasks & milestones (`tasks.is_milestone`), with progress computed from unique completed rows (zero double-counting).
- Weekly and monthly goals (plus daily goals supported by the unified `goals` table).
- Populate sidebar active Projects quick-list.

## Milestone D — Opportunities
- Build `src/services/opportunities.js`.
- Track competitions, scholarships, research programs, internships, and `'other'` opportunities.
- Organization, validated application URL, deadline, `requirements_checklist` (`JSONB`), status, notes, next action, archive.

## Milestone E — Learning & Skills
- Build `src/services/skills.js`.
- Add skills, learning objectives (`learning_goal`), status, notes, inline `milestones` (`JSONB` driving progress %), and useful `resource_links` (`JSONB`). No complex resource DB or practice logs.

## Milestone F — Notes & Journal
- Build `src/services/notes.js`.
- Quick notes, daily journal entries, daily reflections, optional `mood` check-in (`great`, `good`, `regular`, `low`), categories, search, edit, delete, and archive.

## Milestone G — Dashboard Integration, Pomodoro, Archive & Export
- Connect all Today dashboard widgets to live Supabase records (today's habit completion, today's tasks, monthly calendar markers, weekly/monthly goals, upcoming deadlines, active projects, daily reflection).
- Finish client-side Pomodoro timer (`start`, `pause`, `resume`, `reset`, customizable focus & break durations — no session-history table).
- Wire `ArchivePage` (restore / permanently delete across archived records) and `SettingsPage` (display name, theme sync, Pomodoro defaults, JSON/CSV client-side export).
- Full QA pass across desktop, tablet, and mobile + Vercel deployment.
