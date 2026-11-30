import { usePreferences } from '../lib/preferences.jsx';

// − value + control. The buttons disable at min/max so the quantity can never leave the range.
export default function QtyStepper({ value, min = 1, max, onChange, disabled = false }) {
  const { t } = usePreferences();
  const button = 'grid size-12 place-items-center text-xl font-semibold disabled:opacity-30 enabled:hover:bg-ink/5';
  return (
    <div role="group" aria-label={t('qty.label')} className={`inline-flex items-center rounded-full border border-line ${disabled ? 'opacity-40' : ''}`}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={disabled || value <= min}
        aria-label={t('qty.less')} className={`${button} rounded-l-full`}>−</button>
      <output aria-live="polite" className="min-w-10 text-center text-lg font-semibold tabular-nums">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={disabled || value >= max}
        aria-label={t('qty.more')} className={`${button} rounded-r-full`}>+</button>
    </div>
  );
}
