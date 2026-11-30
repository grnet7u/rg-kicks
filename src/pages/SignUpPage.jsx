import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { Field, Notice, primaryButton } from '../components/Field.jsx';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { errorKey, signUp } from '../features/auth/api.js';
import SocialSignIn from '../features/auth/SocialSignIn.jsx';
import { usePreferences } from '../lib/preferences.jsx';

export default function SignUpPage() {
  const { t } = usePreferences();
  const { user } = useAuth();
  const [state, setState] = useState({ busy: false, error: '', sentTo: '' });

  if (user) return <Navigate to="/account" replace />;

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get('password') !== form.get('confirm')) {
      setState({ busy: false, error: t('auth.err.mismatch'), sentTo: '' });
      return;
    }
    setState({ busy: true, error: '', sentTo: '' });
    try {
      await signUp(form.get('email'), form.get('password'));
      setState({ busy: false, error: '', sentTo: form.get('email') });
    } catch (err) {
      setState({ busy: false, error: t(errorKey(err)), sentTo: '' });
    }
  }

  if (state.sentTo) {
    return (
      <div className="mx-auto grid w-full max-w-sm gap-4">
        <h1 className="text-3xl font-bold tracking-tight">{t('auth.checkEmail')}</h1>
        <Notice>{t('auth.confirmSent', { email: state.sentTo })}</Notice>
        <Link to="/sign-in" className="underline">{t('auth.signIn')}</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto grid w-full max-w-sm gap-4">
      <h1 className="text-3xl font-bold tracking-tight">{t('auth.signUp')}</h1>
      <Notice tone="error">{state.error}</Notice>
      <SocialSignIn next="/account" />
      <Field label={t('auth.email')} name="email" type="email" autoComplete="email" required />
      <Field label={t('auth.password')} name="password" type="password" autoComplete="new-password" minLength={8} required hint={t('auth.passwordHint')} />
      <Field label={t('auth.confirm')} name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      <button className={primaryButton} disabled={state.busy}>{state.busy ? t('state.loading') : t('auth.signUp')}</button>
      <Link to="/sign-in" className="text-sm underline">{t('auth.haveAccount')}</Link>
    </form>
  );
}
