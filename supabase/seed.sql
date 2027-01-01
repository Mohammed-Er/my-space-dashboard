-- ============================================================================
-- My Space — Synthetic Development Seed Data
-- ============================================================================
-- Contains fictional sample data only. Never run with personal data or in
-- production. Replace the placeholder UUID below with a real dev auth.users id
-- in your local copy or Supabase SQL Editor before executing.
-- ============================================================================

DO $$
DECLARE
  v_user_id UUID := '00000000-0000-0000-0000-000000000000';
  v_cat_wellness UUID := gen_random_uuid();
  v_cat_study UUID := gen_random_uuid();
  v_cat_personal UUID := gen_random_uuid();
  v_habit_walk UUID := gen_random_uuid();
  v_habit_read UUID := gen_random_uuid();
  v_habit_stretch UUID := gen_random_uuid();
  v_project_portfolio UUID := gen_random_uuid();
BEGIN
  IF v_user_id = '00000000-0000-0000-0000-000000000000' THEN
    RAISE NOTICE 'Skipping seed: replace v_user_id with a valid auth.users UUID.';
    RETURN;
  END IF;

  INSERT INTO public.user_settings (user_id, display_name, theme, pomodoro_focus_minutes, pomodoro_break_minutes, timezone)
  VALUES (v_user_id, 'Alex (Demo)', 'light', 25, 5, 'UTC')
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.categories (id, user_id, name, scope, color) VALUES
    (v_cat_wellness, v_user_id, 'Wellness', 'habit', '#f36b16'),
    (v_cat_study, v_user_id, 'Study', 'task', '#4f7cac'),
    (v_cat_personal, v_user_id, 'Reflection', 'note', '#6b8e6b');

  INSERT INTO public.habits (id, user_id, category_id, name, routine_period, recurrence_type, recurrence_days, sort_order) VALUES
    (v_habit_walk, v_user_id, v_cat_wellness, 'Morning walk (20 min)', 'morning', 'daily', '{}', 0),
    (v_habit_read, v_user_id, v_cat_wellness, 'Read 15 pages', 'evening', 'daily', '{}', 1),
    (v_habit_stretch, v_user_id, v_cat_wellness, 'Mobility stretch session', 'custom', 'custom_weekdays', ARRAY[1, 3, 5]::smallint[], 2);

  INSERT INTO public.habit_logs (user_id, habit_id, log_date, completed, completed_at) VALUES
    (v_user_id, v_habit_walk, CURRENT_DATE - 1, true, now() - interval '1 day'),
    (v_user_id, v_habit_read, CURRENT_DATE - 1, true, now() - interval '1 day'),
    (v_user_id, v_habit_walk, CURRENT_DATE, true, now());

  INSERT INTO public.projects (id, user_id, name, description, color, start_date, deadline, status, notes) VALUES
    (v_project_portfolio, v_user_id, 'Portfolio Refresh', 'Rebuild personal portfolio with recent case studies.', '#f36b16', CURRENT_DATE - 7, CURRENT_DATE + 21, 'active', 'Keep layout minimal and fast.');

  INSERT INTO public.tasks (user_id, project_id, category_id, title, description, due_date, due_time, priority, status, is_milestone, completed_at) VALUES
    (v_user_id, v_project_portfolio, v_cat_study, 'Outline case study sections', 'Draft structure for two featured projects.', CURRENT_DATE, '10:00', 'high', 'done', false, now()),
    (v_user_id, v_project_portfolio, v_cat_study, 'Complete initial wireframe', 'First milestone for portfolio refresh.', CURRENT_DATE + 4, NULL, 'high', 'in_progress', true, NULL),
    (v_user_id, NULL, v_cat_study, 'Review database normalization notes', 'Quick recap before next study session.', CURRENT_DATE + 2, '18:30', 'medium', 'todo', false, NULL);

  INSERT INTO public.goals (user_id, title, description, period, start_date, end_date, is_completed) VALUES
    (v_user_id, 'Finish wireframe milestone', 'Wrap up main layout draft.', 'weekly', CURRENT_DATE, CURRENT_DATE + 6, false),
    (v_user_id, 'Publish updated portfolio', 'Complete build and deploy.', 'monthly', date_trunc('month', CURRENT_DATE)::date, (date_trunc('month', CURRENT_DATE) + interval '1 month - 1 day')::date, false);

  INSERT INTO public.opportunities (user_id, name, organization, opportunity_type, official_url, deadline, status, next_action, notes, requirements_checklist) VALUES
    (v_user_id, 'Spring Design Challenge', 'Example Collective', 'competition', 'https://example.com/challenge', CURRENT_DATE + 18, 'preparing', 'Finalize concept summary', 'Synthetic sample application.',
     '[{"id":"req-1","text":"Register account","is_completed":true},{"id":"req-2","text":"Submit concept PDF","is_completed":false}]'::jsonb),
    (v_user_id, 'Community Fellowship', 'Sample Foundation', 'other', 'https://example.com/fellowship', CURRENT_DATE + 35, 'interested', 'Read eligibility guidelines', 'Uses the other opportunity type.', '[]'::jsonb);

  INSERT INTO public.skills (user_id, name, description, learning_goal, status, notes, milestones, resource_links) VALUES
    (v_user_id, 'PostgreSQL Fundamentals', 'Schema design, indexing, and RLS.', 'Design secure relational databases independently.', 'learning', 'Focus on practical queries.',
     '[{"id":"ms-1","title":"Practice joins and constraints","is_completed":true},{"id":"ms-2","title":"Write and test RLS policies","is_completed":false}]'::jsonb,
     '[{"id":"lnk-1","title":"PostgreSQL Docs","url":"https://www.postgresql.org/docs/"}]'::jsonb);

  INSERT INTO public.notes (user_id, category_id, entry_type, title, content, entry_date, mood) VALUES
    (v_user_id, v_cat_personal, 'journal', 'Daily Reflection', 'Focused morning session. Good momentum on the project outline.', CURRENT_DATE, 'good'),
    (v_user_id, v_cat_personal, 'note', 'Reading ideas', 'Keep a short list of design and systems books to revisit.', CURRENT_DATE, NULL);
END $$;
