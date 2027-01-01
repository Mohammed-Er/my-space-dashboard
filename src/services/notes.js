import { supabase } from '../lib/supabase';

const NOTE_COLUMNS =
  'id, user_id, category_id, entry_type, title, content, entry_date, mood, archived_at, created_at, updated_at';

export async function listNotes({ includeArchived = false, entryType = null } = {}) {
  let query = supabase
    .from('notes')
    .select(NOTE_COLUMNS)
    .order('entry_date', { ascending: false })
    .order('updated_at', { ascending: false });

  if (!includeArchived) {
    query = query.is('archived_at', null);
  }
  if (entryType) {
    query = query.eq('entry_type', entryType);
  }

  const { data, error } = await query;
  return { data: data ?? [], error };
}

export async function createNote({
  userId,
  categoryId = null,
  entryType = 'note',
  title = '',
  content = '',
  entryDate,
  mood = null,
}) {
  const { data, error } = await supabase
    .from('notes')
    .insert({
      user_id: userId,
      category_id: categoryId || null,
      entry_type: entryType,
      title: title.trim(),
      content: content.trim(),
      entry_date: entryDate,
      mood: entryType === 'journal' ? mood || null : null,
    })
    .select(NOTE_COLUMNS)
    .single();

  return { data, error };
}

export async function updateNote(id, updates) {
  const payload = {};
  if (updates.categoryId !== undefined) payload.category_id = updates.categoryId || null;
  if (updates.entryType !== undefined) payload.entry_type = updates.entryType;
  if (updates.title !== undefined) payload.title = updates.title.trim();
  if (updates.content !== undefined) payload.content = updates.content.trim();
  if (updates.entryDate !== undefined) payload.entry_date = updates.entryDate;
  if (updates.mood !== undefined) payload.mood = updates.mood || null;
  if (payload.entry_type === 'note') payload.mood = null;

  const { data, error } = await supabase
    .from('notes')
    .update(payload)
    .eq('id', id)
    .select(NOTE_COLUMNS)
    .single();

  return { data, error };
}

export async function archiveNote(id) {
  const { data, error } = await supabase
    .from('notes')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)
    .select(NOTE_COLUMNS)
    .single();

  return { data, error };
}

export async function deleteNote(id) {
  const { error } = await supabase.from('notes').delete().eq('id', id);
  return { error };
}
