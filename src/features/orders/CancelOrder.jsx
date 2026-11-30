import { useState } from 'react';
import { useToast } from '../../components/Toast.jsx';
import { usePreferences } from '../../lib/preferences.jsx';
import { cancelOrder } from './api.js';

// Shown only for unpaid, unfulfilled orders; Postgres (cancel_order) re-checks owner and state.
export default function CancelOrder({ order, onDone }) {
  const { t } = usePreferences();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  if (order.payment_status !== 'pending' || order.fulfillment_status !== 'unfulfilled') return null;

  async function cancel() {
    setBusy(true);
    const result = await cancelOrder(order.id).catch(() => null);
    setBusy(false);
    setConfirming(false);
    toast(t(result === 'cancelled' ? 'orders.cancelled' : 'orders.cancelFailed'));
    onDone();
  }

  if (!confirming) {
    return <button type="button" onClick={() => setConfirming(true)} className="btn btn-ghost">{t('orders.cancel')}</button>;
  }
  return (
    <div role="group" aria-label={t('orders.cancel')} className="flex w-full flex-wrap items-center gap-2 text-sm">
      <p className="mr-auto">{t('orders.cancelAsk')}</p>
      <button type="button" onClick={cancel} disabled={busy} className="btn btn-primary">{t('orders.cancelConfirm')}</button>
      <button type="button" onClick={() => setConfirming(false)} className="btn btn-ghost">{t('orders.cancelKeep')}</button>
    </div>
  );
}
