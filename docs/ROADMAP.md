# MY SPACE — DEVELOPMENT ROADMAP

Each milestone is small, testable, and aligned with `docs/PRODUCT_SPEC.md`, `docs/DATABASE.md`, and `AGENTS.md`. Work proceeds **one milestone at a time** on a feature branch; ESLint, production build, browser checks, console errors, and screenshots are verified before closing each milestone.

---

## Completed Foundation
- **Architecture & Spec:** Reviewed requirements, standardized `design-references/dashboard-reference.png`, locked React + JavaScript + Vite + Regular CSS + ESLint stack.
- **Dashboard App Shell & Polish:** Permanent desktop sidebar, responsive tablet/mobile drawer, light/dark themes with pre-paint persistence, all 10 routes + `/login` shell, clean empty states (no milestone badges or dev jargon), interactive `MonthlyCalendarCard` with actual local dates and month navigation.

---

## Completed: Database Foundation & Authentication
- Installed `@supabase/supabase-js` only.
- Applied `supabase/migrations/0001_initial_schema.sql` (10 core tables, constraints, 11 triggers, 10 indexes, 40 RLS policies + cross-user FK checks) and `0002_revoke_unneeded_authenticated_privileges.sql` (40 authenticated grants, 0 anon grants), plus synthetic `supabase/seed.sql`.
- Added `src/lib/supabase.js`, `src/hooks/useAuth.js`, `src/components/auth/AuthProvider.jsx`, `src/components/layout/ProtectedRoute.jsx`, real sign-in/out, and lazy `user_settings` upsert.
- Verified schema, project deletion trigger, cross-user isolation, FK ownership protection, anon denial, login, logout, protected routes, and session persistence.

---

## Completed & Merged: Milestone A — Habits & Routines
- Built `src/services/habits.js` and `src/services/categories.js` (scoped category CRUD reusable across sections).
- Create, edit, delete, and archive habits; custom habit categories (`habit` / `general`).
- Morning, evening, and custom routines; `daily` and `selected_weekdays` recurrence (1 day = weekly, multiple = custom).
- Separate `habit_logs` records per date (no duplicate habit definitions).
- Local `created_at` boundary: habits do not count as scheduled, missed, or completable on dates before their local creation date (preserving any existing historical logs).
- Complete/uncomplete habits, 14-day historical completion view + per-habit inline history, previous days' progress, and habit/routine reordering (`sort_order`).
- Verified via ESLint, production build, multi-timezone (`UTC`, `Europe/Athens`, `America/New_York`) midnight unit tests, full authenticated browser QA, secret scan, logout persistence verification, and merged into `main`.

## Completed & Merged: Milestone B — Tasks & Planner
- Built `src/services/tasks.js` and lightweight `src/services/projects.js` (`listActiveProjects`).
- Tasks CRUD with descriptions, local due dates, optional times, priorities, scoped categories (`task` / `general`), completion status (`todo` / `in_progress` / `done`), archive, delete confirmation, and optional project link.
- Derived *Today*, *Upcoming*, *Overdue*, *All active*, and *Completed* views.
- Daily, weekly, and monthly Planner views displaying real task dates, optional times, goals, project deadlines, and opportunity deadlines (with quick day drill-down and `+ Add task`).
- Smooth view switching (no full-screen loading flash after initial load) and milestone/project invariant guard in `updateTask`.
- Verified via diff/security review, ESLint, production build, Milestone A & B unit tests, authenticated Milestone B browser QA, and merged into `main`. *(Post-fix live browser regression re-run was blocked by browser-subagent quota.)*

## Completed & Merged: Milestone C — Projects & Goals
- Expanded `src/services/projects.js` (full CRUD + sidebar sync event) and added `src/services/goals.js`.
- Projects CRUD (name, description, color dot, start date, deadline, status, inline notes, archive, delete confirmation).
- Project tasks & milestones (`tasks.is_milestone`), inline quick-add, link existing unlinked tasks, unlink task, and progress computed from unique active rows (zero double-counting).
- Daily, weekly, and monthly goals CRUD with start/end date validation and completion toggle.
- Populated sidebar active Projects quick-list (`?project=<id>` expands target project directly).
- Added interactive goal completion toggle inside Planner Day view.
- Verified via diff/security review, ESLint, production build, Node unit tests, and user-approved manual authenticated QA; merged into `main`.

## Milestone D — Opportunities *(Implemented — Pending Comprehensive Review)*
- Built `src/services/opportunities.js` and `src/features/opportunities/*`.
- Tracks competitions, scholarships, research programs, internships, and `'other'` opportunities with type & status filters, validated `http(s)://` URLs, deadlines, inline `requirements_checklist` (`JSONB`), status, notes, next action, archive, and confirm-delete.

## Milestone E — Learning & Skills *(Implemented — Pending Comprehensive Review)*
- Built `src/services/skills.js` and `src/features/learning/*`.
- Full CRUD for skills with objective, status, notes, inline JSONB milestones (add/edit/complete/remove + progress %), inline JSONB resource links (add/edit/remove with `http(s)://` validation), archive, and confirm-delete.

## Milestone F — Notes & Journal *(Implemented — Pending Comprehensive Review)*
- Built `src/services/notes.js` and `src/features/notes/*`.
- Unified notes & journal entries (`entry_type`), local dates, scoped categories (`note` / `general`), search, optional `mood` check-in (`great`, `good`, `regular`, `low`), edit, delete, and archive. Deep-link support for Today's reflection.

## Milestone G — Dashboard Integration, Pomodoro, Archive & Export *(Implemented — Pending Comprehensive Review)*
- Connected all Today dashboard widgets to live Supabase data: habit completion & toggle, today's/overdue tasks, monthly calendar markers (click → `/planner?date=`), weekly/monthly goal toggles, upcoming deadlines, active projects, daily reflection.
- Completed client-side Pomodoro timer (`usePomodoro.js` + `PomodoroCard.jsx`: start, pause, resume, reset, focus/break toggle, custom durations; no session history DB).
- Completed `ArchivePage.jsx` across all 8 archivable tables (restore & permanent delete).
- Completed `SettingsPage.jsx` (display name, synced theme, Pomodoro defaults, timezone, client-side JSON/CSV export).
