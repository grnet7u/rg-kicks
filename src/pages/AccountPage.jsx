import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Field, Notice, primaryButton } from '../components/Field.jsx';
import Status from '../components/Status.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { fetchProfile, saveProfile, signOut, validPhone } from '../features/auth/api.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

export default function AccountPage() {
  const { t } = usePreferences();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const location = useLocation();
  const profile = useAsync(() => fetchProfile(user.id), user.id);
  const [state, setState] = useState({ busy: false, error: '', info: location.state?.notice ? t(location.state.notice) : '' });

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = { full_name: form.get('full_name').trim(), phone: form.get('phone').replace(/\s/g, '') };
    if (!validPhone(values.phone)) {
      setState({ busy: false, error: t('account.badPhone'), info: '' });
      return;
    }
    setState({ busy: true, error: '', info: '' });
    try {
      await saveProfile(user.id, values);
      setState({ busy: false, error: '', info: '' });
      toast(t('account.saved'));
    } catch {
      setState({ busy: false, error: t('state.error'), info: '' });
    }
  }

  async function leave() {
    await signOut().catch(() => {});
    navigate('/', { replace: true });
  }

  return (
    <div className="mx-auto grid w-full max-w-md gap-6">
      <div className="grid gap-1">
        <h1 className="text-3xl font-bold tracking-tight">{t('account.title')}</h1>
        <p className="text-muted">{user.email}</p>
      </div>
      <Status status={profile.status} retry={profile.retry}>
        {/* Status children are built even in the error state, so guard on data, not status */}
        {!profile.data ? <p>{t('state.loading')}</p> : (
          <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-line bg-surface p-5">
            <Notice tone="error">{state.error}</Notice>
            <Notice>{state.info}</Notice>
            <Field label={t('account.name')} name="full_name" autoComplete="name" maxLength={120} defaultValue={profile.data.full_name} />
            <Field label={t('account.phone')} name="phone" type="tel" autoComplete="tel" inputMode="tel" defaultValue={profile.data.phone} hint={t('account.phoneHint')} />
            <button className={`${primaryButton} w-fit`} disabled={state.busy}>{state.busy ? t('state.loading') : t('account.save')}</button>
          </form>
        )}
      </Status>
      <div className="flex flex-wrap gap-4 text-sm">
        <Link to="/orders" className="underline">{t('orders.title')}</Link>
        <Link to="/reset-password" className="underline">{t('auth.changePassword')}</Link>
        <button type="button" onClick={leave} className="underline">{t('auth.signOut')}</button>
      </div>
    </div>
  );
}
