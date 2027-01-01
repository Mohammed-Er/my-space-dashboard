import { supabase } from '../lib/supabase';

const PROJECT_COLUMNS =
  'id, user_id, name, description, color, start_date, deadline, status, notes, archived_at, created_at, updated_at';

/**
 * Lightweight active projects lookup used by Tasks, Planner, and Sidebar.
 */
export async function listActiveProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('id, name, color, deadline, status')
    .is('archived_at', null)
    .order('name', { ascending: true });

  return { data: data ?? [], error };
}

export async function listProjects({ includeArchived = false } = {}) {
  let query = supabase
    .from('projects')
    .select(PROJECT_COLUMNS)
    .order('created_at', { ascending: false });

  if (!includeArchived) {
    query = query.is('archived_at', null);
  }

  const { data, error } = await query;
  return { data: data ?? [], error };
}

export async function createProject({
  userId,
  name,
  description = null,
  color = '#f36b16',
  startDate = null,
  deadline = null,
  status = 'active',
  notes = null,
}) {
  const { data, error } = await supabase
    .from('projects')
    .insert({
      user_id: userId,
      name: name.trim(),
      description: description?.trim() || null,
      color: color || null,
      start_date: startDate || null,
      deadline: deadline || null,
      status,
      notes: notes?.trim() || null,
    })
    .select(PROJECT_COLUMNS)
    .single();

  return { data, error };
}

export async function updateProject(id, updates) {
  const payload = {};
  if (updates.name !== undefined) payload.name = updates.name.trim();
  if (updates.description !== undefined) payload.description = updates.description?.trim() || null;
  if (updates.color !== undefined) payload.color = updates.color || null;
  if (updates.startDate !== undefined) payload.start_date = updates.startDate || null;
  if (updates.deadline !== undefined) payload.deadline = updates.deadline || null;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.notes !== undefined) payload.notes = updates.notes?.trim() || null;

  const { data, error } = await supabase
    .from('projects')
    .update(payload)
    .eq('id', id)
    .select(PROJECT_COLUMNS)
    .single();

  return { data, error };
}

export async function archiveProject(id) {
  const { data, error } = await supabase
    .from('projects')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)
    .select(PROJECT_COLUMNS)
    .single();

  return { data, error };
}

export async function deleteProject(id) {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  return { error };
}

export function notifyProjectsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('myspace:projects-changed'));
  }
}
