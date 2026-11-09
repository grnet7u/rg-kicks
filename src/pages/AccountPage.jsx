import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Field, Notice, primaryButton } from '../components/Field.jsx';
import Icon from '../components/Icon.jsx';
import Status from '../components/Status.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { fetchProfile, saveProfile, signOut, validPhone } from '../features/auth/api.js';
import { formatMnt } from '../features/catalog/filters.js';
import { fetchMyOrders } from '../features/orders/api.js';
import OrderItemsPreview from '../features/orders/OrderItemsPreview.jsx';
import { customerSummary, initials } from '../features/orders/summary.js';
import { usePreferences } from '../lib/preferences.jsx';
import { useAsync } from '../lib/useAsync.js';

// Profile dashboard: who you are, your order numbers, recent orders and the editable profile form.
export default function AccountPage() {
  const { t, lang } = usePreferences();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const location = useLocation();
  const profile = useAsync(() => fetchProfile(user.id), user.id);
  const orders = useAsync(() => fetchMyOrders(user.id), `orders-${user.id}`);
  const [state, setState] = useState({ busy: false, error: '', info: location.state?.notice ? t(location.state.notice) : '' });
  const date = new Intl.DateTimeFormat(lang === 'mn' ? 'mn-MN' : 'en-GB', { dateStyle: 'medium' });
  const summary = orders.data ? customerSummary(orders.data) : null;
  const name = profile.data?.full_name ?? '';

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
      profile.retry(); // header shows the saved name
    } catch {
      setState({ busy: false, error: t('state.error'), info: '' });
    }
  }

  async function leave() {
    await signOut().catch(() => {});
    navigate('/', { replace: true });
  }

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-center gap-4 rounded-3xl border border-line bg-surface p-5">
        <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-ink text-xl font-bold text-inverse">{initials(name, user.email)}</span>
        <div className="grid flex-1 gap-0.5">
          <h1 className="text-2xl font-bold tracking-tight">{name || t('account.title')}</h1>
          <p className="text-sm text-muted">{user.email}</p>
          <p className="text-xs text-muted">{t('account.memberSince', { date: date.format(new Date(user.created_at)) })}</p>
        </div>
        {isAdmin && <Link to="/admin" className="btn btn-ghost"><Icon name="shield" />{t('nav.admin')}</Link>}
      </header>

      <Status status={orders.status} retry={orders.retry}>
        {!summary ? <p>{t('state.loading')}</p> : (
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat icon="package" label={t('account.stat.orders')} value={summary.orders} />
            <Stat icon="refresh" label={t('account.stat.awaiting')} value={summary.awaiting} />
            <Stat icon="shield" label={t('account.stat.spent')} value={formatMnt(summary.spent)} hint={t('account.stat.spentHint')} />
            <Stat icon="bag" label={t('account.stat.pairs')} value={summary.pairs} />
          </dl>
        )}
      </Status>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="recent-orders" className="grid content-start gap-3 rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="recent-orders" className="text-lg font-semibold">{t('account.recent')}</h2>
            <Link to="/orders" className="text-sm underline">{t('account.allOrders')}</Link>
          </div>
          {!summary ? null : summary.recent.length === 0 ? (
            <div className="grid justify-items-start gap-2 text-sm">
              <p className="text-muted">{t('orders.empty')}</p>
              <Link to="/shop" className="btn btn-primary">{t('cart.browse')}</Link>
            </div>
          ) : (
            <ul className="grid gap-2">
              {summary.recent.map((o) => (
                <li key={o.id} className="grid gap-3 rounded-xl border border-line p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link to={`/orders/${o.id}`} className="grid gap-0.5 hover:underline">
                      <span className="font-semibold">{t('orders.number', { id: o.id })}</span>
                      <span className="text-xs text-muted">{date.format(new Date(o.created_at))} · {formatMnt(o.total_mnt)}</span>
                    </Link>
                    <span className="flex items-center gap-2">
                      <span className="rounded-full border border-line px-2.5 py-0.5 text-xs">{t(`payment.${o.payment_status}`)}</span>
                      {o.payment_status === 'pending' && (
                        <Link to={`/orders/${o.id}`} state={{ pay: true }} className="btn btn-primary min-h-9 px-3 text-xs">{t('pay.open')}</Link>
                      )}
                    </span>
                  </div>
                  <OrderItemsPreview items={o.order_items} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="grid content-start gap-4">
          <Status status={profile.status} retry={profile.retry}>
            {/* Status children are built even in the error state, so guard on data, not status */}
            {!profile.data ? <p>{t('state.loading')}</p> : (
              <form onSubmit={submit} aria-labelledby="profile-title" className="grid gap-4 rounded-2xl border border-line bg-surface p-5">
                <h2 id="profile-title" className="text-lg font-semibold">{t('account.profile')}</h2>
                <Notice tone="error">{state.error}</Notice>
                <Notice>{state.info}</Notice>
                <Field label={t('account.name')} name="full_name" autoComplete="name" maxLength={120} defaultValue={profile.data.full_name} />
                <Field label={t('account.phone')} name="phone" type="tel" autoComplete="tel" inputMode="tel" defaultValue={profile.data.phone} hint={t('account.phoneHint')} />
                <button className={`${primaryButton} w-fit`} disabled={state.busy}>{state.busy ? t('state.loading') : t('account.save')}</button>
              </form>
            )}
          </Status>
          <nav aria-label={t('account.links')} className="grid gap-1 rounded-2xl border border-line bg-surface p-2 text-sm">
            <Link to="/orders" className="flex min-h-11 items-center gap-3 rounded-xl px-3 hover:bg-ink/5"><Icon name="package" />{t('orders.title')}</Link>
            <Link to="/cart" className="flex min-h-11 items-center gap-3 rounded-xl px-3 hover:bg-ink/5"><Icon name="bag" />{t('cart.title')}</Link>
            <Link to="/reset-password" className="flex min-h-11 items-center gap-3 rounded-xl px-3 hover:bg-ink/5"><Icon name="lock" />{t('auth.changePassword')}</Link>
            <button type="button" onClick={leave} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-left hover:bg-ink/5"><Icon name="logOut" />{t('auth.signOut')}</button>
          </nav>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value, hint }) {
  return (
    <div className="grid content-start gap-1 rounded-2xl border border-line bg-surface p-4">
      <dt className="flex items-center gap-2 text-sm text-muted"><Icon name={icon} size={16} />{label}</dt>
      <dd className="text-2xl font-bold tracking-tight">{value}</dd>
      {hint && <dd className="text-xs text-muted">{hint}</dd>}
    </div>
  );
}
