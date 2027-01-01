import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from '../../hooks/authContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { ensureUserSettings } from '../../services/settings';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [settingsError, setSettingsError] = useState(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return undefined;
    }

    let isMounted = true;

    const initSettingsForUser = async (userId) => {
      if (!userId) return;
      const { error } = await ensureUserSettings(userId);
      if (!isMounted) return;
      if (error) {
        setSettingsError(error.message);
      } else {
        setSettingsError(null);
      }
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return;
      if (!error) {
        setSession(data.session ?? null);
        if (data.session?.user?.id) {
          initSettingsForUser(data.session.user.id);
        }
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession ?? null);
      if (event === 'SIGNED_IN' && nextSession?.user?.id) {
        initSettingsForUser(nextSession.user.id);
      }
      if (event === 'SIGNED_OUT') {
        setSettingsError(null);
      }
      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: new Error(
          'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.',
        ),
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    return { data, error };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return { error: null };
    const { error } = await supabase.auth.signOut();
    return { error };
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      isConfigured: isSupabaseConfigured,
      settingsError,
      signIn,
      signOut,
    }),
    [session, loading, settingsError, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
