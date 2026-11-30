import QRCode from 'qrcode';
import { useEffect, useRef, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { usePreferences } from '../../lib/preferences.jsx';
import { formatMnt } from '../catalog/filters.js';
import { POLL_LIMIT, POLL_MS, qrTarget, safeBankLinks } from './payment.js';

// Payment window: QR, order items and totals, live status. It never marks anything paid itself;
// "paid" only appears after the database accepted a server-verified Botxon (QPay) payment.
export default function PaymentDialog({ order, open, onClose, onRefresh, refreshing }) {
  const { t } = usePreferences();
  const dialog = useRef(null);
  const [qr, setQr] = useState(null);
  const payment = order.payments?.[0];
  const target = qrTarget(payment, `${window.location.origin}/orders/${order.id}`);
  const pending = order.payment_status === 'pending';
  const banks = pending ? safeBankLinks(payment?.bank_links) : [];

  useEffect(() => {
    const d = dialog.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    let current = true;
    // Dark on white in both themes: scanners need the contrast.
    QRCode.toDataURL(target.text, { margin: 1, width: 240, errorCorrectionLevel: 'M', color: { dark: '#0d0e10', light: '#ffffff' } })
      .then((url) => current && setQr(url), () => current && setQr(null));
    return () => { current = false; };
  }, [target.text]);

  // Bounded auto-refresh while the window is open and the order is still pending.
  useEffect(() => {
    if (!open || !pending) return;
    let ticks = 0;
    const id = setInterval(() => { if (++ticks > POLL_LIMIT) clearInterval(id); else onRefresh(); }, POLL_MS);
    return () => clearInterval(id);
  }, [open, pending, onRefresh]);

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="pay-title"
      className="m-auto w-[min(44rem,calc(100%-2rem))] max-w-none rounded-3xl bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 id="pay-title" className="text-lg font-semibold">{t('pay.title', { id: order.id })}</h2>
        <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-ink/10">
          <Icon name="x" label={t('pay.close')} />
        </button>
      </div>

      <div className="grid gap-6 p-5 sm:grid-cols-[15rem_1fr]">
        <div className="grid content-start justify-items-center gap-3 text-center">
          {order.payment_status === 'paid' ? (
            <div className="grid size-60 place-items-center rounded-2xl border border-line">
              <span className="grid justify-items-center gap-2 font-semibold"><Icon name="check" size={40} />{t('payment.paid')}</span>
            </div>
          ) : (
            <div className="rounded-2xl bg-white p-2 shadow-inner">
              {qr ? <img src={qr} width="224" height="224" alt={target.demo ? t('pay.qrDemoAlt') : t('pay.qrAlt')} />
                : <div className="size-56" aria-hidden="true" />}
            </div>
          )}
          <p className="text-3xl font-bold tracking-tight">{formatMnt(order.total_mnt)}</p>
          {target.demo ? (
            <p role="note" className="rounded-xl border border-dashed border-ink/40 p-2 text-xs">{t('pay.demoQr')}</p>
          ) : payment?.follow_up_url && (
            <a href={payment.follow_up_url} target="_blank" rel="noreferrer" className="btn btn-primary w-full">{t('pay.openPayment')}</a>
          )}
          {banks.length > 0 && (
            // Deeplinks open a bank app, so they matter on phones; on desktop the QR is enough.
            <section aria-labelledby="pay-banks" className="grid w-full gap-2 md:hidden">
              <h3 id="pay-banks" className="text-sm font-semibold">{t('pay.banks')}</h3>
              <ul className="grid grid-cols-3 gap-2">
                {banks.map((b) => (
                  <li key={b.link}>
                    <a href={b.link} className="grid min-h-20 justify-items-center gap-1 rounded-xl border border-line p-2 text-xs hover:bg-ink/5 focus-visible:outline-2">
                      {b.logo ? <img src={b.logo} alt="" width="32" height="32" loading="lazy" className="size-8 rounded-lg" /> : <Icon name="zap" />}
                      <span className="line-clamp-2">{b.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="grid content-start gap-4 text-sm">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="text-muted">{t('orders.payment')}</dt>
            <dd role="status" className="font-semibold">{t(`payment.${order.payment_status}`)}</dd>
            {payment && <><dt className="text-muted">{t('pay.reference')}</dt><dd className="font-mono text-xs leading-5">{payment.transaction_ref}</dd></>}
          </dl>

          <section aria-labelledby="pay-items" className="grid gap-2">
            <h3 id="pay-items" className="font-semibold">{t('orders.items')}</h3>
            <ul className="grid gap-1.5">
              {order.order_items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3">
                  <span>{i.product_name} · EU {Number(i.size_eu)} × {i.quantity}</span>
                  <span className="whitespace-nowrap">{formatMnt(i.unit_price_mnt * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="grid grid-cols-[1fr_auto] gap-1 border-t border-line pt-2">
              <dt>{t('cart.subtotal')}</dt><dd>{formatMnt(order.subtotal_mnt)}</dd>
              <dt>{t('cart.delivery')}</dt><dd>{order.delivery_fee_mnt === 0 ? t('cart.free') : formatMnt(order.delivery_fee_mnt)}</dd>
              <dt className="font-semibold">{t('cart.total')}</dt><dd className="font-semibold">{formatMnt(order.total_mnt)}</dd>
            </dl>
          </section>

          {pending && (
            <div className="grid gap-2">
              <p className="text-xs text-muted">{t('pay.waiting')}</p>
              <button type="button" onClick={onRefresh} disabled={refreshing} className="btn btn-ghost w-fit">
                <Icon name="refresh" />{refreshing ? t('state.loading') : t('pay.refresh')}
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
