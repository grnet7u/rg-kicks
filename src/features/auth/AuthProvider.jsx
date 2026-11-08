import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';

// Single owner of the Supabase session. Pages read it with useAuth().
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const user = session?.user ?? null;
  const value = {
    user,
    loading,
    recovering,
    doneRecovering: () => setRecovering(false),
    // UI hint only. The database checks the same JWT claim in RLS.
    isAdmin: user?.app_metadata?.role === 'admin',
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
