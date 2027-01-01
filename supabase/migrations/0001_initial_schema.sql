-- ============================================================================
-- My Space — Initial Schema (10 Core Tables)
-- Migration: 0001_initial_schema.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper trigger functions
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. user_settings
-- ----------------------------------------------------------------------------

CREATE TABLE public.user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT 'My Space' CHECK (length(trim(display_name)) > 0),
  theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  pomodoro_focus_minutes INTEGER NOT NULL DEFAULT 25 CHECK (pomodoro_focus_minutes BETWEEN 1 AND 180),
  pomodoro_break_minutes INTEGER NOT NULL DEFAULT 5 CHECK (pomodoro_break_minutes BETWEEN 1 AND 60),
  timezone TEXT NOT NULL DEFAULT 'UTC' CHECK (length(trim(timezone)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. categories
-- ----------------------------------------------------------------------------

CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  scope TEXT NOT NULL DEFAULT 'general' CHECK (scope IN ('general', 'habit', 'task', 'note')),
  color TEXT,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. habits
-- ----------------------------------------------------------------------------

CREATE TABLE public.habits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  routine_period TEXT NOT NULL DEFAULT 'morning' CHECK (routine_period IN ('morning', 'evening', 'custom')),
  routine_name TEXT,
  recurrence_type TEXT NOT NULL DEFAULT 'daily' CHECK (recurrence_type IN ('daily', 'selected_weekdays')),
  recurrence_days SMALLINT[] NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT habits_recurrence_days_check CHECK (
    (recurrence_type = 'daily' AND cardinality(recurrence_days) = 0)
    OR (
      recurrence_type = 'selected_weekdays'
      AND cardinality(recurrence_days) > 0
      AND recurrence_days <@ ARRAY[0, 1, 2, 3, 4, 5, 6]::smallint[]
    )
  )
);

-- ----------------------------------------------------------------------------
-- 4. habit_logs
-- ----------------------------------------------------------------------------

CREATE TABLE public.habit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_id UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT true,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT habit_logs_habit_date_unique UNIQUE (habit_id, log_date)
);

-- ----------------------------------------------------------------------------
-- 5. projects (created before tasks for FK reference)
-- ----------------------------------------------------------------------------

CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  description TEXT,
  color TEXT,
  start_date DATE,
  deadline DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed')),
  notes TEXT,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT projects_date_range_check CHECK (
    start_date IS NULL OR deadline IS NULL OR deadline >= start_date
  )
);

-- ----------------------------------------------------------------------------
-- 6. tasks (includes project milestones via is_milestone)
-- ----------------------------------------------------------------------------

CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  description TEXT,
  due_date DATE,
  due_time TIME,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
  is_milestone BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT tasks_milestone_requires_project CHECK (
    NOT is_milestone OR project_id IS NOT NULL
  )
);

-- Preserve ordinary tasks (and convert milestones to ordinary tasks) when a project is deleted
CREATE OR REPLACE FUNCTION public.handle_project_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  UPDATE public.tasks
  SET project_id = NULL,
      is_milestone = false
  WHERE project_id = OLD.id
    AND user_id = OLD.user_id;
  RETURN OLD;
END;
$$;

CREATE TRIGGER trg_projects_before_delete
  BEFORE DELETE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_project_delete();

-- ----------------------------------------------------------------------------
-- 7. goals
-- ----------------------------------------------------------------------------

CREATE TABLE public.goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  description TEXT,
  period TEXT NOT NULL CHECK (period IN ('daily', 'weekly', 'monthly')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT goals_date_range_check CHECK (end_date >= start_date)
);

-- ----------------------------------------------------------------------------
-- 8. opportunities
-- ----------------------------------------------------------------------------

CREATE TABLE public.opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  organization TEXT,
  opportunity_type TEXT NOT NULL CHECK (
    opportunity_type IN ('competition', 'scholarship', 'research', 'internship', 'other')
  ),
  official_url TEXT,
  deadline DATE,
  status TEXT NOT NULL DEFAULT 'researching' CHECK (
    status IN ('researching', 'preparing', 'submitted', 'accepted', 'rejected', 'closed')
  ),
  next_action TEXT,
  notes TEXT,
  requirements_checklist JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(requirements_checklist) = 'array'
  ),
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 9. skills
-- ----------------------------------------------------------------------------

CREATE TABLE public.skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  description TEXT,
  learning_goal TEXT,
  status TEXT NOT NULL DEFAULT 'learning' CHECK (
    status IN ('queued', 'learning', 'paused', 'completed')
  ),
  notes TEXT,
  milestones JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(milestones) = 'array'
  ),
  resource_links JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (
    jsonb_typeof(resource_links) = 'array'
  ),
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 10. notes (unified notes & journal entries)
-- ----------------------------------------------------------------------------

CREATE TABLE public.notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  entry_type TEXT NOT NULL DEFAULT 'note' CHECK (entry_type IN ('note', 'journal')),
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  mood TEXT CHECK (mood IS NULL OR mood IN ('great', 'good', 'regular', 'low')),
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- updated_at triggers (all 10 tables)
-- ----------------------------------------------------------------------------

CREATE TRIGGER trg_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_habits_updated_at
  BEFORE UPDATE ON public.habits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_habit_logs_updated_at
  BEFORE UPDATE ON public.habit_logs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_goals_updated_at
  BEFORE UPDATE ON public.goals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_opportunities_updated_at
  BEFORE UPDATE ON public.opportunities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_skills_updated_at
  BEFORE UPDATE ON public.skills
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_notes_updated_at
  BEFORE UPDATE ON public.notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------------------

CREATE UNIQUE INDEX idx_categories_user_scope_name
  ON public.categories (user_id, scope, lower(name));

CREATE INDEX idx_habits_user_active_order
  ON public.habits (user_id, sort_order) WHERE archived_at IS NULL;

CREATE INDEX idx_habit_logs_user_date
  ON public.habit_logs (user_id, log_date DESC);

CREATE INDEX idx_tasks_user_due_status
  ON public.tasks (user_id, due_date, status) WHERE archived_at IS NULL;

CREATE INDEX idx_tasks_project_active
  ON public.tasks (project_id) WHERE project_id IS NOT NULL AND archived_at IS NULL;

CREATE INDEX idx_goals_user_period_dates
  ON public.goals (user_id, period, start_date, end_date) WHERE archived_at IS NULL;

CREATE INDEX idx_projects_user_status
  ON public.projects (user_id, status) WHERE archived_at IS NULL;

CREATE INDEX idx_opportunities_user_deadline
  ON public.opportunities (user_id, deadline) WHERE archived_at IS NULL;

CREATE INDEX idx_skills_user_status
  ON public.skills (user_id, status) WHERE archived_at IS NULL;

CREATE INDEX idx_notes_user_type_date
  ON public.notes (user_id, entry_type, entry_date DESC) WHERE archived_at IS NULL;

-- ----------------------------------------------------------------------------
-- Security: Explicit table privileges & RLS on all 10 tables
-- ----------------------------------------------------------------------------

REVOKE ALL ON TABLE
  public.user_settings,
  public.categories,
  public.habits,
  public.habit_logs,
  public.projects,
  public.tasks,
  public.goals,
  public.opportunities,
  public.skills,
  public.notes
FROM PUBLIC, anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.user_settings,
  public.categories,
  public.habits,
  public.habit_logs,
  public.projects,
  public.tasks,
  public.goals,
  public.opportunities,
  public.skills,
  public.notes
TO authenticated;

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- RLS Policies (authenticated owners only + cross-user FK ownership checks)
-- ----------------------------------------------------------------------------

-- user_settings
CREATE POLICY user_settings_select ON public.user_settings
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY user_settings_insert ON public.user_settings
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY user_settings_update ON public.user_settings
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY user_settings_delete ON public.user_settings
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- categories
CREATE POLICY categories_select ON public.categories
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY categories_insert ON public.categories
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY categories_update ON public.categories
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY categories_delete ON public.categories
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- habits (verify optional category_id belongs to caller)
CREATE POLICY habits_select ON public.habits
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY habits_insert ON public.habits
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.id = category_id AND c.user_id = auth.uid()
      )
    )
  );
CREATE POLICY habits_update ON public.habits
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.id = category_id AND c.user_id = auth.uid()
      )
    )
  );
CREATE POLICY habits_delete ON public.habits
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- habit_logs (verify habit_id belongs to caller)
CREATE POLICY habit_logs_select ON public.habit_logs
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY habit_logs_insert ON public.habit_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.habits h
      WHERE h.id = habit_id AND h.user_id = auth.uid()
    )
  );
CREATE POLICY habit_logs_update ON public.habit_logs
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.habits h
      WHERE h.id = habit_id AND h.user_id = auth.uid()
    )
  );
CREATE POLICY habit_logs_delete ON public.habit_logs
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- projects
CREATE POLICY projects_select ON public.projects
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY projects_insert ON public.projects
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY projects_update ON public.projects
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY projects_delete ON public.projects
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- tasks (verify optional project_id and category_id belong to caller)
CREATE POLICY tasks_select ON public.tasks
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY tasks_insert ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      project_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.projects p
        WHERE p.id = project_id AND p.user_id = auth.uid()
      )
    )
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.id = category_id AND c.user_id = auth.uid()
      )
    )
  );
CREATE POLICY tasks_update ON public.tasks
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND (
      project_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.projects p
        WHERE p.id = project_id AND p.user_id = auth.uid()
      )
    )
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.id = category_id AND c.user_id = auth.uid()
      )
    )
  );
CREATE POLICY tasks_delete ON public.tasks
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- goals
CREATE POLICY goals_select ON public.goals
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY goals_insert ON public.goals
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY goals_update ON public.goals
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY goals_delete ON public.goals
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- opportunities
CREATE POLICY opportunities_select ON public.opportunities
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY opportunities_insert ON public.opportunities
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY opportunities_update ON public.opportunities
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY opportunities_delete ON public.opportunities
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- skills
CREATE POLICY skills_select ON public.skills
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY skills_insert ON public.skills
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY skills_update ON public.skills
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY skills_delete ON public.skills
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- notes (verify optional category_id belongs to caller)
CREATE POLICY notes_select ON public.notes
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY notes_insert ON public.notes
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.id = category_id AND c.user_id = auth.uid()
      )
    )
  );
CREATE POLICY notes_update ON public.notes
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.categories c
        WHERE c.id = category_id AND c.user_id = auth.uid()
      )
    )
  );
CREATE POLICY notes_delete ON public.notes
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
