import { supabase } from '../lib/supabase';

/**
 * Lightweight active projects lookup used by Tasks & Planner selectors.
 * Full project CRUD is added in Milestone C.
 */
export async function listActiveProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('id, name, color, deadline, status')
    .is('archived_at', null)
    .order('name', { ascending: true });

  return { data: data ?? [], error };
}
