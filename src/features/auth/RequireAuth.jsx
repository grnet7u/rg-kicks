import { Navigate, Outlet, useLocation } from 'react-router';
import { usePreferences } from '../../lib/preferences.jsx';
import { useAuth } from './AuthProvider.jsx';

// Route guard for UX only; RLS still rejects data access without the right session.
export default function RequireAuth({ admin = false }) {
  const { user, isAdmin, loading } = useAuth();
  const { t } = usePreferences();
  const location = useLocation();

  if (loading) return <p>{t('state.loading')}</p>;
  if (!user) return <Navigate to={`/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (admin && !isAdmin) return <p role="alert" className="rounded-xl border border-line p-6">{t('auth.adminOnly')}</p>;
  return <Outlet />;
}
