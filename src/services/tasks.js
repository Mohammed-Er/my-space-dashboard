import { supabase } from '../lib/supabase';

const TASK_COLUMNS =
  'id, user_id, project_id, category_id, title, description, due_date, due_time, priority, status, is_milestone, completed_at, archived_at, created_at, updated_at';

export async function listTasks({ includeArchived = false, startDate = null, endDate = null } = {}) {
  let query = supabase
    .from('tasks')
    .select(TASK_COLUMNS)
    .order('due_date', { ascending: true, nullsFirst: false })
    .order('due_time', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (!includeArchived) {
    query = query.is('archived_at', null);
  }
  if (startDate) {
    query = query.gte('due_date', startDate);
  }
  if (endDate) {
    query = query.lte('due_date', endDate);
  }

  const { data, error } = await query;
  return { data: data ?? [], error };
}

export async function createTask({
  userId,
  title,
  description = null,
  dueDate = null,
  dueTime = null,
  priority = 'medium',
  categoryId = null,
  projectId = null,
  status = 'todo',
  isMilestone = false,
}) {
  const normalizedProjectId = projectId || null;
  const normalizedMilestone = Boolean(isMilestone && normalizedProjectId);

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      title: title.trim(),
      description: description?.trim() || null,
      due_date: dueDate || null,
      due_time: dueTime || null,
      priority,
      category_id: categoryId || null,
      project_id: normalizedProjectId,
      status,
      is_milestone: normalizedMilestone,
      completed_at: status === 'done' ? new Date().toISOString() : null,
    })
    .select(TASK_COLUMNS)
    .single();

  return { data, error };
}

export async function updateTask(id, updates) {
  const payload = {};
  if (updates.title !== undefined) payload.title = updates.title.trim();
  if (updates.description !== undefined) payload.description = updates.description?.trim() || null;
  if (updates.dueDate !== undefined) payload.due_date = updates.dueDate || null;
  if (updates.dueTime !== undefined) payload.due_time = updates.dueTime || null;
  if (updates.priority !== undefined) payload.priority = updates.priority;
  if (updates.categoryId !== undefined) payload.category_id = updates.categoryId || null;
  if (updates.projectId !== undefined) {
    payload.project_id = updates.projectId || null;
    if (!payload.project_id) {
      payload.is_milestone = false;
    }
  }
  if (updates.isMilestone !== undefined) {
    payload.is_milestone =
      payload.project_id === null ? false : Boolean(updates.isMilestone);
  }
  if (updates.status !== undefined) {
    payload.status = updates.status;
    payload.completed_at = updates.status === 'done' ? new Date().toISOString() : null;
  }

  const { data, error } = await supabase
    .from('tasks')
    .update(payload)
    .eq('id', id)
    .select(TASK_COLUMNS)
    .single();

  return { data, error };
}

export async function setTaskStatus(id, status) {
  return updateTask(id, { status });
}

export async function archiveTask(id) {
  const { data, error } = await supabase
    .from('tasks')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)
    .select(TASK_COLUMNS)
    .single();

  return { data, error };
}

export async function deleteTask(id) {
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  return { error };
}

/**
 * Lightweight read helper for Planner context (goals & opportunity deadlines).
 * Full CRUD lives in Milestones C & D.
 */
export async function listPlannerContext({ startDate, endDate }) {
  const [goalsRes, oppsRes, projectsRes] = await Promise.all([
    supabase
      .from('goals')
      .select('id, title, period, start_date, end_date, is_completed')
      .is('archived_at', null)
      .lte('start_date', endDate)
      .gte('end_date', startDate)
      .order('start_date', { ascending: true }),
    supabase
      .from('opportunities')
      .select('id, name, organization, opportunity_type, deadline, status')
      .is('archived_at', null)
      .not('deadline', 'is', null)
      .gte('deadline', startDate)
      .lte('deadline', endDate)
      .order('deadline', { ascending: true }),
    supabase
      .from('projects')
      .select('id, name, color, deadline, status')
      .is('archived_at', null)
      .order('name', { ascending: true }),
  ]);

  const error = goalsRes.error || oppsRes.error || projectsRes.error || null;
  return {
    goals: goalsRes.data ?? [],
    opportunities: oppsRes.data ?? [],
    projects: projectsRes.data ?? [],
    error,
  };
}
