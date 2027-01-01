# MY SPACE — ARCHITECTURE

## 1. Product Requirements Review

### Summary
My Space is a private, single-user-per-account personal productivity and life-management web application. It consolidates ten cohesive areas behind one authenticated workspace:

| Area | Primary Route | Core Purpose |
| --- | --- | --- |
| Today (Dashboard) | `/` | Compact, information-rich daily hub backed by live records |
| Planner | `/planner` | Daily, weekly, and monthly views across tasks, goals, deadlines, and milestones |
| Habits & Routines | `/habits` | Habit definitions (morning/evening/custom, recurrence, ordering) + per-date logs |
| Tasks | `/tasks` | Actionable items with date/time, priority, category, status, optional project link |
| Projects & Goals | `/projects` | Projects with milestone-driven progress + daily/weekly/monthly goals |
| Opportunities | `/opportunities` | Competitions, scholarships, research programs, internships + requirement checklists |
| Learning | `/learning` | Simple list of skills being learned (no resource DB or session history) |
| Notes & Journal | `/notes` | Single notes system distinguishing `note` vs `journal` entries with search & archive |
| Archive | `/archive` | Unified view of records with `archived_at IS NOT NULL` (restore or delete) |
| Settings | `/settings` | Light/dark theme, custom categories, basic account info, Pomodoro defaults, JSON/CSV export |

An unauthenticated route (`/login`) guards the application. Public registration is disabled.

### Current Repository Baseline
- The workspace uses a React + JavaScript + Vite template (`react` 19.3.1, `vite` 8.4.5, `.jsx`/`.js` sources). Per confirmed project decisions, we keep JavaScript and regular CSS (CSS custom properties) rather than migrating to TypeScript or Tailwind CSS.
- Screenshot path standardized to `design-references/dashboard-reference.png` (hyphenated folder name).

### Visual Reference Reconciliation (`design-references/dashboard-reference.png`)
The reference establishes the layout shell and palette: warm off-white canvas (`#F5F4F1`), white cards (`12–16px` radii, subtle borders/shadows), charcoal primary text, muted gray secondary text, burnt orange accent (`#F36B16`), permanent desktop sidebar (with active projects quick-list, Settings, and theme toggle at the bottom), and an asymmetric bento-style Today dashboard.

To remain strictly compliant with `AGENTS.md` and `docs/PRODUCT_SPEC.md`, the following elements from the screenshot are **adapted or excluded**:

| Element in Reference | Decision | Rationale |
| --- | --- | --- |
| "Sync with google calendar" button | **Excluded** | Unnecessary external integration (`PRODUCT_SPEC.md` §18) |
| Notification bell badges on reminder cards | **Adapted** to timed-task / upcoming-deadline cards | No complex notification system (`PRODUCT_SPEC.md` §18) |
| Decorative yoga illustration in "Well done!" card | **Adapted** to compact Lucide icon + status text | Avoid decorative illustrations (`AGENTS.md` §3) |
| "My mood: Regular" status | **Supported** as optional journal wellbeing check-in | General wellbeing check-ins allowed (`AGENTS.md` §7); no calories, weight, or measurements |
| "Daily Affirmation" card | **Adapted** to Daily Reflection card | Matches `PRODUCT_SPEC.md` §4 using today's journal entry in `notes` |
| Compact sidebar nav (6 items) | **Expanded** cleanly to all 10 required routes | Matches `PRODUCT_SPEC.md` §3 while keeping the same visual weight and footer controls |

### Key Architectural Risks Identified
1. **Timezone drift on dates:** Calling `new Date().toISOString().slice(0, 10)` shifts dates by UTC offset and corrupts habit logs, "Today" tasks, and planner boundaries. Mitigation: store logical dates as PostgreSQL `DATE` (`YYYY-MM-DD`) and centralize all local-date helpers in `src/lib/dates.js`.
2. **Data leaks in multi-row queries:** Forgetting `user_id` filters or missing RLS `WITH CHECK` clauses exposes cross-user data if another account is ever added. Mitigation: enable RLS on all 10 tables with strict owner policies and verify with a second synthetic account.
3. **Oversized dashboard component:** `TodayPage` aggregates 7 domains. Mitigation: decompose each dashboard card into a focused component under `src/features/dashboard/` and fetch independent domain slices via `src/services/`.
4. **Scope creep from the reference mockup:** Trying to match decorative extras (external calendar sync, alerts, illustrations, analytics) adds maintenance cost without product value. Mitigation: enforce the exclusion list in Section 5 below.

---

## 2. Application Architecture

My Space uses a **client-side SPA + Supabase BaaS** architecture—no custom backend server, no separate API layer, no global state-management framework.

```mermaid
flowchart LR
    Browser["Browser (React 19 + JS + Vite SPA)"]
    Router["React Router (Protected Routes)"]
    UI["Pages & Feature Components (Regular CSS + Lucide)"]
    Services["src/services/* (Domain Queries)"]
    Client["Supabase JS Client (Anon Key Only)"]
    Auth["Supabase Auth (Private, Signup Off)"]
    DB["Supabase PostgreSQL (10 Core Tables + RLS)"]

    Browser --> Router --> UI --> Services --> Client
    Client --> Auth
    Client --> DB
```

### Architectural Principles
1. **Direct, thin data layer:** Each domain has one small module in `src/services/` exposing plain async CRUD functions (`list`, `getById`, `create`, `update`, `archive`, `restore`, `remove`). Components never construct raw Supabase queries inline.
2. **Local component state + route reloads:** With a single authenticated user and modest record counts, React state (`useState`/`useEffect`) plus a lightweight reload callback is simpler and more predictable than Redux, Zustand, or TanStack Query. Revisit only if real latency issues emerge.
3. **Derived data over redundant storage:**
   - Task buckets (*Today*, *Upcoming*, *Overdue*, *Completed*) are derived from `status`, `due_date`, and local today.
   - Project progress percentage is computed dynamically from linked `tasks` (both regular tasks and `is_milestone = true` rows, counted once each so milestones are never double-counted).
   - Archive views query `archived_at IS NOT NULL` across archivable tables.
4. **Client-side Pomodoro timer:** Managed by a pure `usePomodoro` hook initialized from `user_settings` focus/break defaults. No database writes or session history. Optionally mirror timer target timestamp in `localStorage` only if preserving an active countdown across accidental refreshes is desired.
5. **Client-side data export:** JSON and CSV export in `SettingsPage` reads the authenticated user's tables via `src/services/` (enforced by RLS), formats the output in `src/lib/export.js`, and triggers a browser download. No Edge Functions required.
6. **Theme handling:** Light/dark mode uses a `data-theme="light|dark"` attribute on `<html>` driven by CSS custom properties in `src/styles/tokens.css`. The preference is cached in `localStorage` to prevent a flash of the wrong theme on reload (and persisted in `user_settings.theme` starting in Milestone 3).
7. **Responsive layout:**
   - Desktop (`lg+`): permanent left sidebar (`~240px`) + fluid main content canvas (`#F5F4F1` light / neutral dark equivalent).
   - Tablet/Mobile (`< lg`): top compact header with menu toggle opening a collapsible slide-over sidebar drawer.
8. **Auth & Security boundary:**
   - All app routes except `/login` sit behind a `<ProtectedRoute>` wrapper consuming `useAuth`.
   - Supabase client uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The `service_role` key is never placed in frontend code, `.env` committed files, or client bundles.
   - Public signup is disabled in the Supabase dashboard; accounts are provisioned manually by the owner.

### Deployment & Environments
- **Version control:** GitHub (`main` stays stable; major milestones use feature branches and focused commits).
- **Database versioning:** SQL migrations live in `supabase/migrations/`; synthetic sample data lives in `supabase/seed.sql`.
- **Hosting:** Vercel serves the static Vite build with SPA rewrite rules (`/* -> /index.html`). Environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) are configured in Vercel project settings.
- **Local secrets:** `.env.local` is gitignored; `.env.example` documents required keys with empty placeholders.

---

## 3. Clean Folder Structure

A flat, feature-oriented structure that keeps files easy to locate without over-layering:

```text
my-space-dashboard/
├── design-references/
│   └── dashboard-reference.png     # Primary visual reference
├── docs/
│   ├── PRODUCT_SPEC.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   └── ROADMAP.md
├── supabase/
│   ├── migrations/                 # Ordered SQL migrations (schema, constraints, indexes, RLS)
│   └── seed.sql                    # Synthetic sample data only (no personal data)
├── public/                         # Static favicon and icons
├── src/
│   ├── main.jsx                    # Entry point
│   ├── App.jsx                     # Router & top-level routes
│   ├── index.css                   # Base styles, resets, typography & CSS token imports
│   ├── styles/
│   │   ├── tokens.css              # Light/dark CSS custom properties
│   │   └── layout.css              # App shell, sidebar, mobile drawer, grid helpers
│   ├── lib/
│   │   ├── supabase.js             # Single Supabase client instance (Milestone 2)
│   │   ├── dates.js                # Local-timezone YYYY-MM-DD, week/month grid helpers (Milestone 2)
│   │   └── export.js               # JSON and CSV serialization + download helper (Milestone 11)
│   ├── services/                   # Supabase CRUD layer (no JSX; Milestone 2+)
│   │   ├── settings.js
│   │   ├── categories.js
│   │   ├── habits.js
│   │   ├── tasks.js
│   │   ├── goals.js
│   │   ├── projects.js
│   │   ├── opportunities.js
│   │   ├── skills.js
│   │   └── notes.js
│   ├── hooks/
│   │   ├── useAuth.js              # Supabase session listener + sign-in/out (Milestone 2)
│   │   ├── useTheme.js             # Syncs data-theme attribute + localStorage (+ DB in M3)
│   │   └── usePomodoro.js          # Client-side countdown timer state machine (Milestone 7)
│   ├── components/
│   │   ├── ui/                     # Reusable primitives (Card, PageHeader, etc.)
│   │   ├── layout/                 # AppShell, Sidebar, MobileHeader, navConfig
│   │   └── shared/                 # LoadingState, ErrorBanner, EmptyState, ConfirmDialog, StatusBadge
│   ├── features/                   # Focused domain UI modules (prevents oversized pages)
│   │   ├── dashboard/
│   │   ├── habits/
│   │   ├── tasks/
│   │   ├── planner/
│   │   ├── projects/
│   │   ├── opportunities/
│   │   ├── learning/
│   │   ├── notes/
│   │   └── settings/
│   └── pages/                      # Thin route-level pages composing services + feature components
│       ├── LoginPage.jsx
│       ├── TodayPage.jsx
│       ├── PlannerPage.jsx
│       ├── HabitsPage.jsx
│       ├── TasksPage.jsx
│       ├── ProjectsGoalsPage.jsx
│       ├── OpportunitiesPage.jsx
│       ├── LearningPage.jsx
│       ├── NotesPage.jsx
│       ├── ArchivePage.jsx
│       └── SettingsPage.jsx
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
└── vercel.json                     # SPA fallback rewrite to /index.html
```

### Boundaries
- `pages/` own route params, data loading, and page-level feedback (loading/error/empty states).
- `features/` contain domain-specific UI components receiving props and callbacks.
- `components/` are domain-agnostic and reusable across features.
- `services/` are the **only** place importing `src/lib/supabase.js` (aside from `useAuth.js`).
- `lib/dates.js` is the **only** place converting `Date` objects to/from `YYYY-MM-DD` strings.

---

## 4. Recommended Minimal Dependencies

Only packages required for the approved features (installed as each milestone needs them):

- **Milestone 1 (installed):** `react`, `react-dom`, `react-router-dom`, `lucide-react`
- **Milestone 2:** `@supabase/supabase-js`
- **Build tooling (starter):** `vite`, `@vitejs/plugin-react`, `eslint`

No TypeScript, no Tailwind CSS, and no unnecessary libraries: do **not** install Redux/Zustand, TanStack Query, heavy calendar suites (`fullcalendar`, etc.), charting libraries, drag-and-drop widget frameworks, rich-text editors (TipTap/Slate), ORM layers, or notification SDKs.

---

## 5. Unnecessary Complexity to Avoid

Explicitly excluded to keep My Space maintainable, fast, and aligned with `PRODUCT_SPEC.md`:

| Avoid | Why / Simpler Alternative |
| --- | --- |
| Custom Node/Express backend or Edge Functions | Supabase Auth + RLS + client-side export handle everything directly |
| Separate `profiles` or `archive` tables | Use `user_settings` for display name/preferences and `archived_at` on core tables |
| Global state management (Redux, Zustand, Context sprawl) | Route-level fetches + local React state suffice for personal data volumes |
| Complex caching/sync engines or offline CRDTs | Standard online fetch-and-refresh keeps state consistent with PostgreSQL |
| Drag-and-drop dashboard grid or resizable widgets | Predefined bento layout matching the reference screenshot (`PRODUCT_SPEC.md` §4, §18) |
| Third-party calendar/drag-and-drop libraries | Lightweight CSS grid calendar built with `src/lib/dates.js` (~80 lines) |
| Pomodoro session-history table & analytics | In-memory countdown timer only (`PRODUCT_SPEC.md` §12) |
| Learning-resource DB or practice-session logs | Flat `skills` table with goal, status, and notes (`PRODUCT_SPEC.md` §10) |
| Push/email/cron notification system | Simple timed-task display inside Today and Tasks views (`PRODUCT_SPEC.md` §18) |
| Calorie, weight, or body-measurement fields | Explicitly prohibited (`AGENTS.md` §7, `PRODUCT_SPEC.md` §18) |
| Full-text search pipelines or external search services | PostgreSQL `ILIKE` on `notes.title` and `notes.content` is fast at personal scale |
| Public signup, roles, teams, or sharing workflows | Single-owner-per-record private app with RLS isolation |
| AI features, Google Calendar sync, or external webhooks | Out of scope for v1 (`PRODUCT_SPEC.md` §18) |
| Rich-text WYSIWYG editors | Clean multiline `<textarea>` (plain text / simple markdown-friendly notes) |
