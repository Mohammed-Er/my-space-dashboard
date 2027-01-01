import { supabase } from '../lib/supabase';

function detectTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/**
 * Ensures a user_settings row exists for the authenticated user without
 * overwriting existing preferences.
 */
export async function ensureUserSettings(userId) {
  if (!supabase || !userId) return { data: null, error: null };

  const { data, error } = await supabase
    .from('user_settings')
    .upsert(
      {
        user_id: userId,
        timezone: detectTimezone(),
      },
      { onConflict: 'user_id', ignoreDuplicates: true },
    )
    .select()
    .maybeSingle();

  return { data, error };
}
