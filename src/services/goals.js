import { supabase } from '../lib/supabase';

const GOAL_COLUMNS =
  'id, user_id, title, description, period, start_date, end_date, is_completed, completed_at, archived_at, created_at, updated_at';

export async function listGoals({ includeArchived = false, period = null } = {}) {
  let query = supabase
    .from('goals')
    .select(GOAL_COLUMNS)
    .order('start_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (!includeArchived) {
    query = query.is('archived_at', null);
  }
  if (period) {
    query = query.eq('period', period);
  }

  const { data, error } = await query;
  return { data: data ?? [], error };
}

export async function createGoal({
  userId,
  title,
  description = null,
  period = 'weekly',
  startDate,
  endDate,
  isCompleted = false,
}) {
  const { data, error } = await supabase
    .from('goals')
    .insert({
      user_id: userId,
      title: title.trim(),
      description: description?.trim() || null,
      period,
      start_date: startDate,
      end_date: endDate,
      is_completed: Boolean(isCompleted),
      completed_at: isCompleted ? new Date().toISOString() : null,
    })
    .select(GOAL_COLUMNS)
    .single();

  return { data, error };
}

export async function updateGoal(id, updates) {
  const payload = {};
  if (updates.title !== undefined) payload.title = updates.title.trim();
  if (updates.description !== undefined) payload.description = updates.description?.trim() || null;
  if (updates.period !== undefined) payload.period = updates.period;
  if (updates.startDate !== undefined) payload.start_date = updates.startDate;
  if (updates.endDate !== undefined) payload.end_date = updates.endDate;
  if (updates.isCompleted !== undefined) {
    payload.is_completed = Boolean(updates.isCompleted);
    payload.completed_at = updates.isCompleted ? new Date().toISOString() : null;
  }

  const { data, error } = await supabase
    .from('goals')
    .update(payload)
    .eq('id', id)
    .select(GOAL_COLUMNS)
    .single();

  return { data, error };
}

export async function setGoalCompleted(id, isCompleted) {
  return updateGoal(id, { isCompleted });
}

export async function archiveGoal(id) {
  const { data, error } = await supabase
    .from('goals')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)
    .select(GOAL_COLUMNS)
    .single();

  return { data, error };
}

export async function deleteGoal(id) {
  const { error } = await supabase.from('goals').delete().eq('id', id);
  return { error };
}
