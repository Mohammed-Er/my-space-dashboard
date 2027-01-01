import { supabase } from '../lib/supabase';

const OPPORTUNITY_COLUMNS =
  'id, user_id, name, organization, opportunity_type, official_url, deadline, status, next_action, notes, requirements_checklist, archived_at, created_at, updated_at';

export async function listOpportunities({ includeArchived = false } = {}) {
  let query = supabase
    .from('opportunities')
    .select(OPPORTUNITY_COLUMNS)
    .order('deadline', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (!includeArchived) {
    query = query.is('archived_at', null);
  }

  const { data, error } = await query;
  return { data: data ?? [], error };
}

export async function createOpportunity({
  userId,
  name,
  organization = null,
  opportunityType = 'competition',
  officialUrl = null,
  deadline = null,
  status = 'researching',
  nextAction = null,
  notes = null,
  requirementsChecklist = [],
}) {
  const { data, error } = await supabase
    .from('opportunities')
    .insert({
      user_id: userId,
      name: name.trim(),
      organization: organization?.trim() || null,
      opportunity_type: opportunityType,
      official_url: officialUrl?.trim() || null,
      deadline: deadline || null,
      status,
      next_action: nextAction?.trim() || null,
      notes: notes?.trim() || null,
      requirements_checklist: Array.isArray(requirementsChecklist)
        ? requirementsChecklist
        : [],
    })
    .select(OPPORTUNITY_COLUMNS)
    .single();

  return { data, error };
}

export async function updateOpportunity(id, updates) {
  const payload = {};
  if (updates.name !== undefined) payload.name = updates.name.trim();
  if (updates.organization !== undefined) {
    payload.organization = updates.organization?.trim() || null;
  }
  if (updates.opportunityType !== undefined) {
    payload.opportunity_type = updates.opportunityType;
  }
  if (updates.officialUrl !== undefined) {
    payload.official_url = updates.officialUrl?.trim() || null;
  }
  if (updates.deadline !== undefined) payload.deadline = updates.deadline || null;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.nextAction !== undefined) {
    payload.next_action = updates.nextAction?.trim() || null;
  }
  if (updates.notes !== undefined) payload.notes = updates.notes?.trim() || null;
  if (updates.requirementsChecklist !== undefined) {
    payload.requirements_checklist = Array.isArray(updates.requirementsChecklist)
      ? updates.requirementsChecklist
      : [];
  }

  const { data, error } = await supabase
    .from('opportunities')
    .update(payload)
    .eq('id', id)
    .select(OPPORTUNITY_COLUMNS)
    .single();

  return { data, error };
}

export async function archiveOpportunity(id) {
  const { data, error } = await supabase
    .from('opportunities')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)
    .select(OPPORTUNITY_COLUMNS)
    .single();

  return { data, error };
}

export async function deleteOpportunity(id) {
  const { error } = await supabase.from('opportunities').delete().eq('id', id);
  return { error };
}
