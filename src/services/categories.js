import { supabase } from '../lib/supabase';

const CATEGORY_COLUMNS = 'id, user_id, name, scope, color, archived_at, created_at, updated_at';

export async function listCategories({ scopes = null, includeArchived = false } = {}) {
  let query = supabase
    .from('categories')
    .select(CATEGORY_COLUMNS)
    .order('name', { ascending: true });

  if (!includeArchived) {
    query = query.is('archived_at', null);
  }

  if (Array.isArray(scopes) && scopes.length > 0) {
    query = query.in('scope', scopes);
  }

  const { data, error } = await query;
  return { data: data ?? [], error };
}

export async function createCategory({ userId, name, scope = 'general', color = null }) {
  const { data, error } = await supabase
    .from('categories')
    .insert({
      user_id: userId,
      name: name.trim(),
      scope,
      color: color || null,
    })
    .select(CATEGORY_COLUMNS)
    .single();

  return { data, error };
}

export async function updateCategory(id, { name, scope, color }) {
  const updates = {};
  if (name !== undefined) updates.name = name.trim();
  if (scope !== undefined) updates.scope = scope;
  if (color !== undefined) updates.color = color || null;

  const { data, error } = await supabase
    .from('categories')
    .update(updates)
    .eq('id', id)
    .select(CATEGORY_COLUMNS)
    .single();

  return { data, error };
}

export async function archiveCategory(id) {
  const { data, error } = await supabase
    .from('categories')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)
    .select(CATEGORY_COLUMNS)
    .single();

  return { data, error };
}

export async function deleteCategory(id) {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  return { error };
}
