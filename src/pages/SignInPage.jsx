import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Field, Notice, primaryButton } from '../components/Field.jsx';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { errorKey, safeNext, signIn } from '../features/auth/api.js';
import SocialSignIn from '../features/auth/SocialSignIn.jsx';
import { usePreferences } from '../lib/preferences.jsx';

export default function SignInPage() {
  const { t } = usePreferences();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(params.get('next'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to={next} replace />;

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await signIn(form.get('email'), form.get('password'));
      navigate(next, { replace: true });
    } catch (err) {
      setError(t(errorKey(err)));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto grid w-full max-w-sm gap-4">
      <h1 className="text-3xl font-bold tracking-tight">{t('auth.signIn')}</h1>
      <Notice tone="error">{error}</Notice>
      <SocialSignIn next={next} />
      <Field label={t('auth.email')} name="email" type="email" autoComplete="email" required />
      <Field label={t('auth.password')} name="password" type="password" autoComplete="current-password" required />
      <button className={primaryButton} disabled={busy}>{busy ? t('state.loading') : t('auth.signIn')}</button>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <Link to="/reset-password" className="underline">{t('auth.forgot')}</Link>
        <Link to="/sign-up" className="underline">{t('auth.noAccount')}</Link>
      </div>
    </form>
  );
}
