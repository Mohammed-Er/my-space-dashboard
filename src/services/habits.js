import { supabase } from '../lib/supabase';

const HABIT_COLUMNS =
  'id, user_id, category_id, name, routine_period, routine_name, recurrence_type, recurrence_days, sort_order, archived_at, created_at, updated_at';

const HABIT_LOG_COLUMNS =
  'id, user_id, habit_id, log_date, completed, completed_at, created_at, updated_at';

export async function listHabits({ includeArchived = false } = {}) {
  let query = supabase
    .from('habits')
    .select(HABIT_COLUMNS)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (!includeArchived) {
    query = query.is('archived_at', null);
  }

  const { data, error } = await query;
  return { data: data ?? [], error };
}

export async function createHabit({
  userId,
  name,
  categoryId = null,
  routinePeriod = 'morning',
  routineName = null,
  recurrenceType = 'daily',
  recurrenceDays = [],
  sortOrder = 0,
}) {
  const normalizedDays =
    recurrenceType === 'daily'
      ? []
      : [...new Set(recurrenceDays.map(Number))].sort((a, b) => a - b);

  const { data, error } = await supabase
    .from('habits')
    .insert({
      user_id: userId,
      name: name.trim(),
      category_id: categoryId || null,
      routine_period: routinePeriod,
      routine_name: routinePeriod === 'custom' ? routineName?.trim() || 'Custom Routine' : null,
      recurrence_type: recurrenceType,
      recurrence_days: normalizedDays,
      sort_order: sortOrder,
    })
    .select(HABIT_COLUMNS)
    .single();

  return { data, error };
}

export async function updateHabit(
  id,
  { name, categoryId, routinePeriod, routineName, recurrenceType, recurrenceDays, sortOrder },
) {
  const updates = {};
  if (name !== undefined) updates.name = name.trim();
  if (categoryId !== undefined) updates.category_id = categoryId || null;
  if (routinePeriod !== undefined) {
    updates.routine_period = routinePeriod;
    updates.routine_name =
      routinePeriod === 'custom' ? routineName?.trim() || 'Custom Routine' : null;
  } else if (routineName !== undefined) {
    updates.routine_name = routineName?.trim() || null;
  }
  if (recurrenceType !== undefined) {
    updates.recurrence_type = recurrenceType;
    updates.recurrence_days =
      recurrenceType === 'daily'
        ? []
        : [...new Set((recurrenceDays ?? []).map(Number))].sort((a, b) => a - b);
  }
  if (sortOrder !== undefined) updates.sort_order = sortOrder;

  const { data, error } = await supabase
    .from('habits')
    .update(updates)
    .eq('id', id)
    .select(HABIT_COLUMNS)
    .single();

  return { data, error };
}

export async function archiveHabit(id) {
  const { data, error } = await supabase
    .from('habits')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)
    .select(HABIT_COLUMNS)
    .single();

  return { data, error };
}

export async function deleteHabit(id) {
  const { error } = await supabase.from('habits').delete().eq('id', id);
  return { error };
}

/**
 * Persists sort_order values matching the provided ordered habit IDs.
 */
export async function reorderHabits(orderedIds) {
  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from('habits').update({ sort_order: index }).eq('id', id),
    ),
  );
  const failed = results.find((result) => result.error);
  return { error: failed ? failed.error : null };
}

export async function listHabitLogs({ startDate, endDate }) {
  const { data, error } = await supabase
    .from('habit_logs')
    .select(HABIT_LOG_COLUMNS)
    .gte('log_date', startDate)
    .lte('log_date', endDate)
    .order('log_date', { ascending: false });

  return { data: data ?? [], error };
}

export async function setHabitCompletion({ userId, habitId, logDate, completed }) {
  const { data, error } = await supabase
    .from('habit_logs')
    .upsert(
      {
        user_id: userId,
        habit_id: habitId,
        log_date: logDate,
        completed: Boolean(completed),
        completed_at: completed ? new Date().toISOString() : null,
      },
      { onConflict: 'habit_id,log_date' },
    )
    .select(HABIT_LOG_COLUMNS)
    .single();

  return { data, error };
}
