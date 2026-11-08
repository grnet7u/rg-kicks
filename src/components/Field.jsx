import Icon from './Icon.jsx';

export const inputClass = 'min-h-11 w-full rounded-xl border border-line bg-glass-strong px-3 backdrop-blur placeholder:text-muted/70 focus:border-ink/40';
export const primaryButton = 'btn btn-primary';

export function Field({ label, hint, icon, ...input }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <span className="relative">
        {icon && <Icon name={icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />}
        <input className={`${inputClass} ${icon ? 'pl-10' : ''}`} {...input} />
      </span>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

// tone: 'error' is announced immediately, 'info' politely.
export function Notice({ tone = 'info', children }) {
  if (!children) return null;
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`glass flex items-start gap-2 rounded-xl p-3 text-sm ${tone === 'error' ? 'border-ink/40' : ''}`}>
      <Icon name={tone === 'error' ? 'alert' : 'check'} className="mt-0.5" />
      <span>{children}</span>
    </p>
  );
}
