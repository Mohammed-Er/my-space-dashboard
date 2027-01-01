import { supabase } from '../lib/supabase';

function detectTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

const SETTINGS_COLUMNS =
  'user_id, display_name, theme, pomodoro_focus_minutes, pomodoro_break_minutes, timezone, created_at, updated_at';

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
    .select(SETTINGS_COLUMNS)
    .maybeSingle();

  return { data, error };
}

export async function getUserSettings(userId) {
  if (!supabase || !userId) return { data: null, error: null };
  const { data, error } = await supabase
    .from('user_settings')
    .select(SETTINGS_COLUMNS)
    .eq('user_id', userId)
    .maybeSingle();

  return { data, error };
}

export async function updateUserSettings(userId, updates) {
  const payload = { user_id: userId };
  if (updates.displayName !== undefined) {
    payload.display_name = updates.displayName.trim() || 'My Space';
  }
  if (updates.theme !== undefined) {
    payload.theme = updates.theme === 'dark' ? 'dark' : 'light';
  }
  if (updates.pomodoroFocusMinutes !== undefined) {
    payload.pomodoro_focus_minutes = Math.max(1, Math.min(180, Number(updates.pomodoroFocusMinutes) || 25));
  }
  if (updates.pomodoroBreakMinutes !== undefined) {
    payload.pomodoro_break_minutes = Math.max(1, Math.min(60, Number(updates.pomodoroBreakMinutes) || 5));
  }
  if (updates.timezone !== undefined) {
    payload.timezone = updates.timezone.trim() || 'UTC';
  }

  const { data, error } = await supabase
    .from('user_settings')
    .upsert(payload, { onConflict: 'user_id' })
    .select(SETTINGS_COLUMNS)
    .single();

  return { data, error };
}

export function notifySettingsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('myspace:settings-changed'));
  }
}
