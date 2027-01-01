import { supabase } from '../lib/supabase';

const CONVERSATION_COLUMNS = 'id, user_id, title, archived_at, created_at, updated_at';
const MESSAGE_COLUMNS = 'id, user_id, conversation_id, role, content, context_summary, created_at';

export async function listConversations({ includeArchived = false } = {}) {
  let query = supabase
    .from('ai_conversations')
    .select(CONVERSATION_COLUMNS)
    .order('updated_at', { ascending: false });

  if (!includeArchived) {
    query = query.is('archived_at', null);
  }

  const { data, error } = await query;
  return { data: data ?? [], error };
}

export async function createConversation({ userId, title = 'New conversation' }) {
  const { data, error } = await supabase
    .from('ai_conversations')
    .insert({ user_id: userId, title: title.trim() || 'New conversation' })
    .select(CONVERSATION_COLUMNS)
    .single();

  return { data, error };
}

export async function archiveConversation(id) {
  const { data, error } = await supabase
    .from('ai_conversations')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id)
    .select(CONVERSATION_COLUMNS)
    .single();

  return { data, error };
}

export async function deleteConversation(id) {
  const { error } = await supabase.from('ai_conversations').delete().eq('id', id);
  return { error };
}

export async function listMessages(conversationId) {
  const { data, error } = await supabase
    .from('ai_messages')
    .select(MESSAGE_COLUMNS)
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  return { data: data ?? [], error };
}

/**
 * Calls the server-side `ai-assistant` Edge Function.
 * Never calls Gemini directly from the browser and never passes user_id or dates.
 */
export async function sendMessage({ conversationId = null, message }) {
  const { data, error } = await supabase.functions.invoke('ai-assistant', {
    body: {
      conversationId,
      message,
    },
  });

  if (error) {
    let status = error.context?.status ?? null;
    let messageText = error.message || 'Request failed.';
    try {
      if (error.context && typeof error.context.json === 'function') {
        const parsed = await error.context.json();
        if (parsed?.error) messageText = parsed.error;
      }
    } catch {
      // Keep fallback messageText
    }
    const normalized = new Error(messageText);
    normalized.status = status;
    return { data: null, error: normalized };
  }

  return { data, error: null };
}
