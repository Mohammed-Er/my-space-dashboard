import { supabase } from '../lib/supabase';

const SKILL_COLUMNS =
  'id, user_id, name, description, learning_goal, status, notes, milestones, resource_links, archived_at, created_at, updated_at';

export async function listSkills({ includeArchived = false } = {}) {
  let query = supabase
    .from('skills')
    .select(SKILL_COLUMNS)
    .order('created_at', { ascending: false });

  if (!includeArchived) {
    query = query.is('archived_at', null);
  }

  const { data, error } = await query;
  return { data: data ?? [], error };
}

export async function createSkill({
  userId,
  name,
  description = null,
  learningGoal = null,
  status = 'learning',
  notes = null,
  milestones = [],
  resourceLinks = [],
}) {
  const { data, error } = await supabase
    .from('skills')
    .insert({
      user_id: userId,
      name: name.trim(),
      description: description?.trim() || null,
      learning_goal: learningGoal?.trim() || null,
      status,
      notes: notes?.trim() || null,
      milestones: Array.isArray(milestones) ? milestones : [],
      resource_links: Array.isArray(resourceLinks) ? resourceLinks : [],
    })
    .select(SKILL_COLUMNS)
    .single();

  return { data, error };
}

export async function updateSkill(id, updates) {
  const payload = {};
  if (updates.name !== undefined) payload.name = updates.name.trim();
  if (updates.description !== undefined) payload.description = updates.description?.trim() || null;
  if (updates.learningGoal !== undefined) payload.learning_goal = updates.learningGoal?.trim() || null;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.notes !== undefined) payload.notes = updates.notes?.trim() || null;
  if (updates.milestones !== undefined) {
    payload.milestones = Array.isArray(updates.milestones) ? updates.milestones : [];
  }
  if (updates.resourceLinks !== undefined) {
    payload.resource_links = Array.isArray(updates.resourceLinks) ? updates.resourceLinks : [];
  }

  const { data, error } = await supabase
    .from('skills')
    .update(payload)
    .eq('id', id)
    .select(SKILL_COLUMNS)
    .single();

  return { data, error };
}

export async function archiveSkill(id) {
  const { data, error } = await supabase
    .from('skills')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)
    .select(SKILL_COLUMNS)
    .single();

  return { data, error };
}

export async function deleteSkill(id) {
  const { error } = await supabase.from('skills').delete().eq('id', id);
  return { error };
}
