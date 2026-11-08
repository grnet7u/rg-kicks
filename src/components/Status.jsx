import { usePreferences } from '../lib/preferences.jsx';
import { supabase } from '../lib/supabase.js';

// Shared loading / error / missing-config states for data pages.
export default function Status({ status, retry, children }) {
  const { t } = usePreferences();
  if (!supabase) return <p role="alert" className="rounded-xl border border-line p-6">{t('state.noConfig')}</p>;
  if (status === 'error') {
    return (
      <div role="alert" className="grid justify-items-start gap-3 rounded-xl border border-line p-6">
        <p>{t('state.error')}</p>
        <button type="button" onClick={retry} className="min-h-11 rounded-full bg-ink px-5 text-inverse">{t('state.retry')}</button>
      </div>
    );
  }
  return children;
}
