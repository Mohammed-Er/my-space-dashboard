# MY SPACE — DATABASE ARCHITECTURE (FINAL 10-TABLE PROPOSAL)

> **Status:** Proposed for approval. No SQL migration or Supabase code has been applied yet.

## 1. Design Summary

My Space uses **Supabase PostgreSQL** with the **smallest maintainable schema: 10 core tables**.

Simplifications from the earlier 12-table draft:
- **Removed `milestones` table:** Project milestones are stored inside `tasks` with `is_milestone = true`. This guarantees project progress can **never double-count** a milestone that also appears as a task.
- **Removed `opportunity_checklists` table:** Requirements checklists live in `opportunities.requirements_checklist` (`JSONB` array).
- **No separate skill child tables:** Learning milestones and resource links live in `skills.milestones` and `skills.resource_links` (`JSONB` arrays).
- **Added `'other'` opportunity type:** Supports competitions, scholarships, research programs, internships, and other opportunities.
- **No `profiles`, `archive`, or `pomodoro_sessions` tables:** Auth uses Supabase's built-in `auth.users`, display preferences live in `user_settings`, archiving uses nullable `archived_at` timestamps, and the Pomodoro timer is client-side only.

### Core Conventions
- **Primary keys:** `id UUID PRIMARY KEY DEFAULT gen_random_uuid()` (except `user_settings`, which uses `user_id` as its PK).
- **Ownership:** Every table has `user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` (including `habit_logs`).
- **Local dates vs timestamps:** Logical calendar dates (`due_date`, `log_date`, `start_date`, `end_date`, `deadline`, `entry_date`) use `DATE` (`YYYY-MM-DD`). System timestamps (`created_at`, `updated_at`, `completed_at`, `archived_at`) use `TIMESTAMPTZ`.
- **Automatic `updated_at`:** One shared trigger function `set_updated_at()` updates `updated_at = now()` before every row update across all 10 tables.
- **Soft archiving:** Nullable `archived_at TIMESTAMPTZ` on all user-archivable entities (`categories`, `habits`, `tasks`, `goals`, `projects`, `opportunities`, `skills`, `notes`).
- **Constrained values:** `TEXT` + `CHECK` constraints instead of PostgreSQL `ENUM` types so future adjustments remain lightweight.

---

## 2. Entity-Relationship Diagram

> `auth_users` represents Supabase's built-in `auth.users` table (not a custom app table).

```mermaid
erDiagram
    auth_users ||--o| user_settings : owns
    auth_users ||--o{ categories : owns
    auth_users ||--o{ habits : owns
    auth_users ||--o{ habit_logs : owns
    auth_users ||--o{ tasks : owns
    auth_users ||--o{ goals : owns
    auth_users ||--o{ projects : owns
    auth_users ||--o{ opportunities : owns
    auth_users ||--o{ skills : owns
    auth_users ||--o{ notes : owns

    categories |o--o{ habits : categorizes
    categories |o--o{ tasks : categorizes
    categories |o--o{ notes : categorizes

    habits ||--o{ habit_logs : tracks_daily
    projects |o--o{ tasks : groups_tasks_and_milestones

    user_settings {
        uuid user_id PK, FK
        text display_name
        text theme
        integer pomodoro_focus_minutes
        integer pomodoro_break_minutes
        text timezone
        timestamptz created_at
        timestamptz updated_at
    }

    categories {
        uuid id PK
        uuid user_id FK
        text name
        text scope
        text color
        timestamptz archived_at
        timestamptz created_at
        timestamptz updated_at
    }

    habits {
        uuid id PK
        uuid user_id FK
        uuid category_id FK
        text name
        text routine_period
        text routine_name
        text recurrence_type
        smallint[] recurrence_days
        integer sort_order
        timestamptz archived_at
        timestamptz created_at
        timestamptz updated_at
    }

    habit_logs {
        uuid id PK
        uuid user_id FK
        uuid habit_id FK
        date log_date
        boolean completed
        timestamptz completed_at
        timestamptz created_at
        timestamptz updated_at
    }

    tasks {
        uuid id PK
        uuid user_id FK
        uuid project_id FK
        uuid category_id FK
        text title
        text description
        date due_date
        time due_time
        text priority
        text status
        boolean is_milestone
        timestamptz completed_at
        timestamptz archived_at
        timestamptz created_at
        timestamptz updated_at
    }

    goals {
        uuid id PK
        uuid user_id FK
        text title
        text description
        text period
        date start_date
        date end_date
        boolean is_completed
        timestamptz completed_at
        timestamptz archived_at
        timestamptz created_at
        timestamptz updated_at
    }

    projects {
        uuid id PK
        uuid user_id FK
        text name
        text description
        text color
        date start_date
        date deadline
        text status
        text notes
        timestamptz archived_at
        timestamptz created_at
        timestamptz updated_at
    }

    opportunities {
        uuid id PK
        uuid user_id FK
        text name
        text organization
        text opportunity_type
        text official_url
        date deadline
        text status
        text next_action
        text notes
        jsonb requirements_checklist
        timestamptz archived_at
        timestamptz created_at
        timestamptz updated_at
    }

    skills {
        uuid id PK
        uuid user_id FK
        text name
        text description
        text learning_goal
        text status
        text notes
        jsonb milestones
        jsonb resource_links
        timestamptz archived_at
        timestamptz created_at
        timestamptz updated_at
    }

    notes {
        uuid id PK
        uuid user_id FK
        uuid category_id FK
        text entry_type
        text title
        text content
        date entry_date
        text mood
        timestamptz archived_at
        timestamptz created_at
        timestamptz updated_at
    }
```

---

## 3. Complete Table Specifications

### 1. `user_settings`
One row per authenticated user (created on first login via upsert if missing).

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `user_id` | `UUID` | `PRIMARY KEY`, FK → `auth.users(id) ON DELETE CASCADE` | |
| `display_name` | `TEXT` | `NOT NULL DEFAULT 'My Space'` | Sidebar label & greeting |
| `theme` | `TEXT` | `NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark'))` | Synced with theme toggle |
| `pomodoro_focus_minutes` | `INTEGER` | `NOT NULL DEFAULT 25 CHECK (pomodoro_focus_minutes BETWEEN 1 AND 180)` | Focus timer default |
| `pomodoro_break_minutes` | `INTEGER` | `NOT NULL DEFAULT 5 CHECK (pomodoro_break_minutes BETWEEN 1 AND 60)` | Break timer default |
| `timezone` | `TEXT` | `NOT NULL DEFAULT 'UTC'` | IANA name captured from browser on init |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |

### 2. `categories`
User-defined custom categories filtered by scope.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `user_id` | `UUID` | `NOT NULL`, FK → `auth.users(id) ON DELETE CASCADE` | |
| `name` | `TEXT` | `NOT NULL CHECK (length(trim(name)) > 0)` | |
| `scope` | `TEXT` | `NOT NULL DEFAULT 'general' CHECK (scope IN ('general', 'habit', 'task', 'note'))` | Dropdown scoping |
| `color` | `TEXT` | `NULL` | Optional muted hex dot |
| `archived_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |

- **Unique index:** `(user_id, scope, lower(name))`.

### 3. `habits`
Habit and routine definitions (never duplicated per day).

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `user_id` | `UUID` | `NOT NULL`, FK → `auth.users(id) ON DELETE CASCADE` | |
| `category_id` | `UUID` | `NULL`, FK → `categories(id) ON DELETE SET NULL` | |
| `name` | `TEXT` | `NOT NULL CHECK (length(trim(name)) > 0)` | |
| `routine_period` | `TEXT` | `NOT NULL DEFAULT 'morning' CHECK (routine_period IN ('morning', 'evening', 'custom'))` | |
| `routine_name` | `TEXT` | `NULL` | Custom routine label (e.g., `Afternoon`) |
| `recurrence_type` | `TEXT` | `NOT NULL DEFAULT 'daily' CHECK (recurrence_type IN ('daily', 'selected_weekdays'))` | |
| `recurrence_days` | `SMALLINT[]` | `NOT NULL DEFAULT '{}'` | `0` (Sun)–`6` (Sat); 1 day = weekly, multiple = custom |
| `sort_order` | `INTEGER` | `NOT NULL DEFAULT 0` | Reordering habits & routines |
| `archived_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |

- **Check constraint:** `(recurrence_type = 'daily' AND cardinality(recurrence_days) = 0) OR (recurrence_type = 'selected_weekdays' AND cardinality(recurrence_days) > 0 AND recurrence_days <@ ARRAY[0,1,2,3,4,5,6]::smallint[])`.

### 4. `habit_logs`
Separate per-date completion records for each habit.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `user_id` | `UUID` | `NOT NULL`, FK → `auth.users(id) ON DELETE CASCADE` | |
| `habit_id` | `UUID` | `NOT NULL`, FK → `habits(id) ON DELETE CASCADE` | |
| `log_date` | `DATE` | `NOT NULL` | User's local calendar date |
| `completed` | `BOOLEAN` | `NOT NULL DEFAULT true` | Supports checked/unchecked history |
| `completed_at` | `TIMESTAMPTZ` | `NULL` | Set when `completed = true` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |

- **Unique constraint:** `UNIQUE (habit_id, log_date)` for idempotent toggling via `upsert`.

### 5. `tasks`
Regular tasks **and** project milestones (`is_milestone = true`).

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `user_id` | `UUID` | `NOT NULL`, FK → `auth.users(id) ON DELETE CASCADE` | |
| `project_id` | `UUID` | `NULL`, FK → `projects(id) ON DELETE SET NULL` | Deleting a project keeps standalone tasks |
| `category_id` | `UUID` | `NULL`, FK → `categories(id) ON DELETE SET NULL` | |
| `title` | `TEXT` | `NOT NULL CHECK (length(trim(title)) > 0)` | |
| `description` | `TEXT` | `NULL` | |
| `due_date` | `DATE` | `NULL` | Local date |
| `due_time` | `TIME` | `NULL` | Optional wall-clock time |
| `priority` | `TEXT` | `NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high'))` | |
| `status` | `TEXT` | `NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done'))` | |
| `is_milestone` | `BOOLEAN` | `NOT NULL DEFAULT false` | Marks a task as a project milestone |
| `completed_at` | `TIMESTAMPTZ` | `NULL` | Set when `status = 'done'` |
| `archived_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |

- **Constraint:** `NOT is_milestone OR project_id IS NOT NULL` (a milestone always belongs to a project).
  - *Note on deleting a project:* Because `project_id` uses `ON DELETE SET NULL`, the UI either converts milestones to regular tasks (`is_milestone = false`) when unlinking or archives projects instead of hard-deleting them. (Even simpler: in the `UPDATE`/`DELETE` FK trigger or UI delete flow, delete confirmation explains unlinking.) Actually, using a small `BEFORE DELETE ON projects` cleanup in SQL (`UPDATE tasks SET project_id = NULL, is_milestone = false WHERE project_id = OLD.id;`) guarantees the `CHECK` constraint never fails when deleting a project!
- **Derived task buckets (no redundant status column):**
  - *Today:* `archived_at IS NULL AND status <> 'done' AND due_date = local_today`
  - *Upcoming:* `archived_at IS NULL AND status <> 'done' AND due_date > local_today`
  - *Overdue:* `archived_at IS NULL AND status <> 'done' AND due_date < local_today`
  - *Completed:* `archived_at IS NULL AND status = 'done'`

### 6. `goals`
One unified goals table for daily, weekly, and monthly periods.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `user_id` | `UUID` | `NOT NULL`, FK → `auth.users(id) ON DELETE CASCADE` | |
| `title` | `TEXT` | `NOT NULL CHECK (length(trim(title)) > 0)` | |
| `description` | `TEXT` | `NULL` | |
| `period` | `TEXT` | `NOT NULL CHECK (period IN ('daily', 'weekly', 'monthly'))` | |
| `start_date` | `DATE` | `NOT NULL` | Inclusive local date |
| `end_date` | `DATE` | `NOT NULL` | Inclusive local date |
| `is_completed` | `BOOLEAN` | `NOT NULL DEFAULT false` | |
| `completed_at` | `TIMESTAMPTZ` | `NULL` | |
| `archived_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |

- **Check constraint:** `end_date >= start_date`.

### 7. `projects`
Projects with dynamic progress calculated from linked `tasks` (including milestones).

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `user_id` | `UUID` | `NOT NULL`, FK → `auth.users(id) ON DELETE CASCADE` | |
| `name` | `TEXT` | `NOT NULL CHECK (length(trim(name)) > 0)` | |
| `description` | `TEXT` | `NULL` | |
| `color` | `TEXT` | `NULL` | Optional accent dot for sidebar |
| `start_date` | `DATE` | `NULL` | |
| `deadline` | `DATE` | `NULL` | |
| `status` | `TEXT` | `NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed'))` | |
| `notes` | `TEXT` | `NULL` | Lightweight inline project notes |
| `archived_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |

- **Check constraint:** `start_date IS NULL OR deadline IS NULL OR deadline >= start_date`.

#### Project Progress Calculation (Zero Double-Counting)
Because milestones are rows inside `tasks` (`is_milestone = true`), every project task and every project milestone is **one distinct row** in `tasks`:

```text
eligible_items  = rows in tasks WHERE project_id = project.id AND archived_at IS NULL
completed_items = rows in eligible_items WHERE status = 'done'

total_count     = COUNT(eligible_items)
completed_count = COUNT(completed_items)

progress_percent = (total_count == 0) ? 0 : ROUND((completed_count / total_count) * 100)
```

- **Why this works cleanly:** Each item counts **once** toward both numerator and denominator. The UI can display `"4 / 7 done (57%) · 2 milestones"` using the exact same single dataset.

### 8. `opportunities`
Competitions, scholarships, research programs, internships, and other opportunities, with requirements stored as JSONB.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `user_id` | `UUID` | `NOT NULL`, FK → `auth.users(id) ON DELETE CASCADE` | |
| `name` | `TEXT` | `NOT NULL CHECK (length(trim(name)) > 0)` | |
| `organization` | `TEXT` | `NULL` | |
| `opportunity_type` | `TEXT` | `NOT NULL CHECK (opportunity_type IN ('competition', 'scholarship', 'research', 'internship', 'other'))` | Includes `'other'` |
| `official_url` | `TEXT` | `NULL` | Validated as `http(s)://` in UI |
| `deadline` | `DATE` | `NULL` | |
| `status` | `TEXT` | `NOT NULL DEFAULT 'researching' CHECK (status IN ('researching', 'preparing', 'submitted', 'accepted', 'rejected', 'closed'))` | |
| `next_action` | `TEXT` | `NULL` | |
| `notes` | `TEXT` | `NULL` | |
| `requirements_checklist` | `JSONB` | `NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(requirements_checklist) = 'array')` | Simple inline checklist |
| `archived_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |

`requirements_checklist` item shape:
```json
[
  { "id": "req-1", "text": "Submit academic transcript", "is_completed": false }
]
```

### 9. `skills`
Simple skills tracker with lightweight JSONB arrays for milestones and useful links.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `user_id` | `UUID` | `NOT NULL`, FK → `auth.users(id) ON DELETE CASCADE` | |
| `name` | `TEXT` | `NOT NULL CHECK (length(trim(name)) > 0)` | |
| `description` | `TEXT` | `NULL` | Short description |
| `learning_goal` | `TEXT` | `NULL` | Learning objective |
| `status` | `TEXT` | `NOT NULL DEFAULT 'learning' CHECK (status IN ('queued', 'learning', 'paused', 'completed'))` | |
| `notes` | `TEXT` | `NULL` | |
| `milestones` | `JSONB` | `NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(milestones) = 'array')` | Progress computed from completed items |
| `resource_links` | `JSONB` | `NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(resource_links) = 'array')` | Simple bookmarked URLs (no resource DB) |
| `archived_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |

JSONB shapes:
```json
// milestones
[{ "id": "ms-1", "title": "Complete core syntax guide", "is_completed": true }]

// resource_links
[{ "id": "lnk-1", "title": "Official Docs", "url": "https://example.com" }]
```

- **Skill progress:** Computed dynamically from `milestones` (`completed / total`). URLs are validated as `http(s)://` before rendering links.

### 10. `notes`
Unified quick notes, daily journal entries, and daily reflections.

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `user_id` | `UUID` | `NOT NULL`, FK → `auth.users(id) ON DELETE CASCADE` | |
| `category_id` | `UUID` | `NULL`, FK → `categories(id) ON DELETE SET NULL` | |
| `entry_type` | `TEXT` | `NOT NULL DEFAULT 'note' CHECK (entry_type IN ('note', 'journal'))` | Distinguishes notes vs journal |
| `title` | `TEXT` | `NOT NULL DEFAULT ''` | |
| `content` | `TEXT` | `NOT NULL DEFAULT ''` | |
| `entry_date` | `DATE` | `NOT NULL` | Defaults to user's local date |
| `mood` | `TEXT` | `NULL CHECK (mood IS NULL OR mood IN ('great', 'good', 'regular', 'low'))` | Optional check-in for journal entries |
| `archived_at` | `TIMESTAMPTZ` | `NULL` | |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | |

---

## 4. Relationships Summary

| Parent → Child | Cardinality | On Delete | Notes |
| --- | --- | --- | --- |
| `auth.users` → `user_settings` | `1 : 0..1` | `CASCADE` | Preferences per user |
| `auth.users` → other 9 tables | `1 : N` | `CASCADE` | Strict owner isolation |
| `categories` → `habits`, `tasks`, `notes` | `0..1 : N` | `SET NULL` | Removing a category keeps records |
| `habits` → `habit_logs` | `1 : N` | `CASCADE` | Per-date logs removed with habit |
| `projects` → `tasks` | `0..1 : N` | `SET NULL` + trigger clears `is_milestone` | Standalone tasks stay valid |

Standalone entities (linked only to `auth.users`): `goals`, `opportunities`, `skills`.

---

## 5. Indexes

```sql
CREATE UNIQUE INDEX idx_categories_user_scope_name
  ON categories (user_id, scope, lower(name));

CREATE INDEX idx_habits_user_active_order
  ON habits (user_id, sort_order) WHERE archived_at IS NULL;

CREATE INDEX idx_habit_logs_user_date
  ON habit_logs (user_id, log_date DESC);

CREATE INDEX idx_tasks_user_due_status
  ON tasks (user_id, due_date, status) WHERE archived_at IS NULL;

CREATE INDEX idx_tasks_project_active
  ON tasks (project_id) WHERE project_id IS NOT NULL AND archived_at IS NULL;

CREATE INDEX idx_goals_user_period_dates
  ON goals (user_id, period, start_date, end_date) WHERE archived_at IS NULL;

CREATE INDEX idx_projects_user_status
  ON projects (user_id, status) WHERE archived_at IS NULL;

CREATE INDEX idx_opportunities_user_deadline
  ON opportunities (user_id, deadline) WHERE archived_at IS NULL;

CREATE INDEX idx_skills_user_status
  ON skills (user_id, status) WHERE archived_at IS NULL;

CREATE INDEX idx_notes_user_type_date
  ON notes (user_id, entry_type, entry_date DESC) WHERE archived_at IS NULL;
```

---

## 6. Row Level Security (RLS) Policies

1. **Explicit table privileges:** `REVOKE ALL ON TABLE <all 10 tables> FROM PUBLIC, anon;`, `REVOKE REFERENCES, TRIGGER, TRUNCATE ON TABLE <all 10 tables> FROM authenticated;` (applied in `0002_revoke_unneeded_authenticated_privileges.sql` to strip Supabase project defaults), and `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE <all 10 tables> TO authenticated;`. Result: `anon` = 0 grants, `authenticated` = exactly 40 grants (4 DML ops × 10 tables).
2. **Enable RLS on all 10 tables:** (`ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;`).
3. **No anonymous access:** All policies specify `TO authenticated`. Requests with `anon` and no session are denied by both table privileges and RLS.
4. **Standard owner policies on all 10 tables:**
   - `SELECT`: `USING (auth.uid() = user_id)`
   - `INSERT`: `WITH CHECK (auth.uid() = user_id)` *(plus FK check below)*
   - `UPDATE`: `USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)` *(plus FK check below)*
   - `DELETE`: `USING (auth.uid() = user_id)`
5. **Cross-user FK ownership checks (inside `INSERT` & `UPDATE` `WITH CHECK`):**
   - `habit_logs.habit_id`: `EXISTS (SELECT 1 FROM habits h WHERE h.id = habit_id AND h.user_id = auth.uid())`
   - `habits.category_id`, `tasks.category_id`, `notes.category_id`: `category_id IS NULL OR EXISTS (SELECT 1 FROM categories c WHERE c.id = category_id AND c.user_id = auth.uid())`
   - `tasks.project_id`: `project_id IS NULL OR EXISTS (SELECT 1 FROM projects p WHERE p.id = project_id AND p.user_id = auth.uid())`
6. **RLS Verification Checklist (run after applying migration):**
   - Confirm `anon` has no table privileges and cannot `SELECT` or `INSERT` on any of the 10 tables.
   - Using a second temporary synthetic user (User B), confirm User B cannot read, update, delete, or attach a `habit_log`, `category_id`, or `project_id` referencing User A's rows.

---

## 7. SQL Migration Plan

Migrations are committed in Git under `supabase/migrations/`:

1. **`supabase/migrations/0001_initial_schema.sql`**
   - Reusable `set_updated_at()` trigger function.
   - `handle_project_delete()` trigger clearing `is_milestone` when a project is deleted (so `tasks` CHECK constraint always holds).
   - All 10 tables with constraints and defaults.
   - All 10 indexes above.
   - `ENABLE ROW LEVEL SECURITY` + all owner and FK-ownership policies.
2. **`supabase/migrations/0002_revoke_unneeded_authenticated_privileges.sql`**
   - Revokes Supabase-default `REFERENCES`, `TRIGGER`, and `TRUNCATE` privileges from `authenticated` on all 10 tables while keeping `SELECT`, `INSERT`, `UPDATE`, and `DELETE`.
3. **`supabase/seed.sql`** *(optional synthetic dev seed)*
   - Populates realistic fictional records for a separate test account UUID. Do **not** run against your personal account or in production.
4. Future changes add new numbered migrations (`0003_...sql`); applied migrations are never edited retroactively.

---

## 8. Authentication Flow

- **Private workspace:** Public signup is disabled in Supabase Auth. Only manually created/invited accounts can sign in.
- **Frontend setup:**
  - `src/lib/supabase.js` creates one Supabase client using `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. (If env vars are missing, show a clear setup notice instead of crashing silently.)
  - `src/hooks/useAuth.js` reads the current session with `supabase.auth.getSession()`, subscribes to `onAuthStateChange`, and exposes `{ user, session, loading, signIn, signOut }`.
  - `<ProtectedRoute>` wraps all 10 app routes; while `loading`, displays a minimal centered loading indicator; if unauthenticated, redirects to `/login`.
  - `LoginPage.jsx` performs `supabase.auth.signInWithPassword({ email, password })` with clear inline error feedback (no "Sign up" link).
  - On first successful sign-in, the app runs an idempotent `upsert` into `user_settings` (with `ignoreDuplicates: true`) setting `user_id` and the browser's detected IANA `timezone`.
  - `SettingsPage.jsx` includes a working **Sign out** button calling `supabase.auth.signOut()`.

---

## 9. Environment Variables

Configure locally in `.env.local` (gitignored; never commit!) and mirror in Vercel Project Settings → Environment Variables:

```bash
# Public client-safe values only (found in Supabase Dashboard → Project Settings → API)
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

- **Never** add `SUPABASE_SERVICE_ROLE_KEY` or any secret key to frontend code, `.env.example`, or `VITE_*` variables.
- `.env.example` keeps empty placeholders only.

---

## 10. Exact Steps for Creating & Configuring Your Supabase Project

1. **Create project:** Go to https://supabase.com/dashboard → **New Project** → choose a name (e.g., `my-space`), pick a region close to you, generate a strong database password (store in a password manager), and wait for provisioning.
2. **Disable public registration:** Go to **Authentication → Providers → Email** (and **Sign In / Providers** depending on dashboard version) → ensure **Allow new users to sign up** is **OFF** (and disable anonymous sign-ins if shown).
3. **Create your private owner account:** Go to **Authentication → Users → Add user → Create new user** → enter your email and password, check **Auto Confirm User**, and save.
4. **Apply the migration:** Once I create `supabase/migrations/0001_initial_schema.sql`, either:
   - Paste its contents into **SQL Editor → New query → Run**, or
   - Apply via the Supabase CLI (`npx supabase link` + `npx supabase db push`).
5. **Copy client credentials:** Go to **Project Settings → API** → copy the **Project URL** and **anon / publishable public key** (NOT the `service_role` / secret key!).
6. **Configure local env:** Copy `.env.example` to `.env.local` and paste those two values.
7. **Configure Vercel (at deployment time):** Add the same two `VITE_SUPABASE_*` variables in Vercel Project Settings → Environment Variables before deploying.
8. **Optional RLS sanity test:** Temporarily create a second synthetic test user in **Authentication → Users**, verify isolation, then delete the test user.
