-- ============================================================================
-- My Space — Revoke unnecessary default privileges from authenticated role
-- Migration: 0002_revoke_unneeded_authenticated_privileges.sql
-- ============================================================================
-- Keeps SELECT, INSERT, UPDATE, and DELETE on all 10 tables for authenticated.
-- Removes REFERENCES, TRIGGER, and TRUNCATE (granted by Supabase defaults).
-- Does not alter RLS policies or table definitions.
-- ============================================================================

REVOKE REFERENCES, TRIGGER, TRUNCATE ON TABLE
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
FROM authenticated;
