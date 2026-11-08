import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Field, Notice, primaryButton } from '../components/Field.jsx';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { errorKey, requestReset, updatePassword } from '../features/auth/api.js';
import { usePreferences } from '../lib/preferences.jsx';

// Step 1 (no session): ask for an email. Step 2 (opened from the reset email): set a new password.
export default function ResetPasswordPage() {
  const { t } = usePreferences();
  const { user, recovering, doneRecovering } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState({ busy: false, error: '', info: '' });
  const settingPassword = recovering || user;

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState({ busy: true, error: '', info: '' });
    try {
      if (settingPassword) {
        if (form.get('password') !== form.get('confirm')) throw { code: 'mismatch' };
        await updatePassword(form.get('password'));
        doneRecovering();
        navigate('/account', { replace: true, state: { notice: 'auth.passwordChanged' } });
      } else {
        await requestReset(form.get('email'));
        // Same message whether or not the email exists, so accounts cannot be probed.
        setState({ busy: false, error: '', info: t('auth.resetSent') });
      }
    } catch (err) {
      setState({ busy: false, error: t(err.code === 'mismatch' ? 'auth.err.mismatch' : errorKey(err)), info: '' });
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto grid w-full max-w-sm gap-4">
      <h1 className="text-3xl font-bold tracking-tight">{settingPassword ? t('auth.newPassword') : t('auth.resetTitle')}</h1>
      <Notice tone="error">{state.error}</Notice>
      <Notice>{state.info}</Notice>
      {settingPassword ? (
        <>
          <Field label={t('auth.newPassword')} name="password" type="password" autoComplete="new-password" minLength={8} required hint={t('auth.passwordHint')} />
          <Field label={t('auth.confirm')} name="confirm" type="password" autoComplete="new-password" minLength={8} required />
        </>
      ) : (
        <Field label={t('auth.email')} name="email" type="email" autoComplete="email" required />
      )}
      <button className={primaryButton} disabled={state.busy}>
        {state.busy ? t('state.loading') : settingPassword ? t('auth.savePassword') : t('auth.sendReset')}
      </button>
    </form>
  );
}
