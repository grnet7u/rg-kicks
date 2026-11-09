import { useRef, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { usePreferences } from '../../lib/preferences.jsx';
import { findSize, footCm, NIKE_MEN, SIZE_CHART_URL } from './sizeGuide.js';

// "Size guide" button + dialog: Nike's EU/US/UK/cm chart, how to measure, and a foot-length finder.
// variants: this product's sizes; onPick(variantId) selects an in-stock size on the product page.
export default function SizeGuide({ variants, selectedId, onPick }) {
  const { t } = usePreferences();
  const dialog = useRef(null);
  const [cm, setCm] = useState('');
  const result = cm === '' ? undefined : findSize(cm.replace(',', '.'));
  const variantFor = (eu) => variants.find((v) => Number(v.size_eu) === eu);
  const match = result ? variantFor(result.eu) : null;
  const selectedEu = Number(variants.find((v) => v.id === selectedId)?.size_eu);

  return (
    <>
      <button type="button" onClick={() => dialog.current.showModal()} className="inline-flex w-fit items-center gap-1.5 text-sm font-medium underline">
        <Icon name="ruler" size={16} />{t('size.open')}
      </button>
      <dialog ref={dialog} aria-labelledby="size-title"
        className="m-auto w-[min(46rem,calc(100%-2rem))] max-w-none rounded-3xl bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="size-title" className="text-lg font-semibold">{t('size.title')}</h2>
          <button type="button" onClick={() => dialog.current.close()} className="grid size-9 place-items-center rounded-full hover:bg-ink/10">
            <Icon name="x" label={t('size.close')} />
          </button>
        </div>

        <div className="grid max-h-[75svh] gap-6 overflow-y-auto p-5">
          {/* Finder */}
          <section aria-labelledby="size-finder" className="grid gap-3 rounded-2xl border border-line p-4">
            <h3 id="size-finder" className="font-semibold">{t('size.finder')}</h3>
            <label className="grid gap-1.5 text-sm sm:max-w-xs">
              <span>{t('size.footLength')}</span>
              <span className="flex items-center gap-2">
                <input type="number" inputMode="decimal" min="15" max="40" step="0.1" value={cm} onChange={(e) => setCm(e.target.value)}
                  placeholder="26.0" className="min-h-11 w-full rounded-xl border border-line bg-surface px-3" />
                <span className="text-muted">cm</span>
              </span>
            </label>
            <div role="status" className="text-sm">
              {result === undefined ? <span className="text-muted">{t('size.finderHint')}</span>
                : result === null ? <span>{t('size.noMatch')}</span> : (
                  <span className="flex flex-wrap items-center gap-3">
                    <span>{t('size.result', { eu: result.eu, us: result.usM, uk: result.uk })}</span>
                    {match && match.stock > 0
                      ? <button type="button" onClick={() => { onPick(match.id); dialog.current.close(); }} className="btn btn-primary min-h-9 px-4 text-xs">{t('size.pick', { eu: result.eu })}</button>
                      : <span className="text-muted">{t('size.notAvailable')}</span>}
                  </span>
                )}
            </div>
          </section>

          {/* Chart */}
          <section aria-labelledby="size-chart" className="grid gap-2">
            <h3 id="size-chart" className="font-semibold">{t('size.chart')}</h3>
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[34rem] text-sm tabular-nums">
                <thead className="bg-ink/5 text-left">
                  <tr>
                    <th scope="col" className="p-2.5 font-semibold">EU</th>
                    <th scope="col" className="p-2.5 font-semibold">US {t('size.men')}</th>
                    <th scope="col" className="p-2.5 font-semibold">US {t('size.women')}</th>
                    <th scope="col" className="p-2.5 font-semibold">UK</th>
                    <th scope="col" className="p-2.5 font-semibold">CM / JP</th>
                    <th scope="col" className="p-2.5 font-semibold">{t('size.foot')}</th>
                    <th scope="col" className="p-2.5 font-semibold">{t('size.thisShoe')}</th>
                  </tr>
                </thead>
                <tbody>
                  {NIKE_MEN.map((r) => {
                    const v = variantFor(r.eu);
                    const highlight = r.eu === selectedEu || r.eu === result?.eu;
                    return (
                      <tr key={r.eu} className={`border-t border-line ${highlight ? 'bg-ink text-inverse' : ''}`}>
                        <th scope="row" className="p-2.5 text-left font-semibold">{r.eu}</th>
                        <td className="p-2.5">{r.usM}</td>
                        <td className="p-2.5">{r.usW}</td>
                        <td className="p-2.5">{r.uk}</td>
                        <td className="p-2.5">{r.cmjp}</td>
                        <td className="p-2.5">{footCm(r)} cm</td>
                        <td className="p-2.5">{!v ? '—' : v.stock > 0 ? t('size.inStock') : t('product.soldOut')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted">
              {t('size.source')}{' '}
              <a href={SIZE_CHART_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">Nike size chart <Icon name="external" size={12} /></a>
            </p>
          </section>

          {/* How to measure */}
          <section aria-labelledby="size-how" className="grid gap-2">
            <h3 id="size-how" className="font-semibold">{t('size.how')}</h3>
            <ol className="grid gap-1.5 text-sm">
              {[1, 2, 3, 4, 5].map((n) => (
                <li key={n} className="flex gap-3">
                  <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-inverse">{n}</span>
                  <span>{t(`size.step${n}`)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </dialog>
    </>
  );
}
