import { useState } from 'react';
import { Notice } from '../../components/Field.jsx';
import { usePreferences } from '../../lib/preferences.jsx';
import { OAUTH_PROVIDERS, signInWithProvider } from './api.js';

const NAMES = { google: 'Google', apple: 'Apple', facebook: 'Facebook' };

// Official marks: Google's four-colour G, Apple in the text colour, Facebook's blue disc.
const LOGOS = {
  google: (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  ),
  apple: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
      <path d="M16.37 12.6c-.02-2.13 1.74-3.15 1.82-3.2-1-1.45-2.54-1.65-3.08-1.67-1.31-.13-2.56.77-3.22.77-.67 0-1.69-.75-2.78-.73-1.43.02-2.75.83-3.48 2.11-1.49 2.58-.38 6.4 1.07 8.49.71 1.02 1.55 2.17 2.66 2.13 1.07-.04 1.47-.69 2.76-.69 1.29 0 1.65.69 2.78.67 1.15-.02 1.88-1.04 2.58-2.07.81-1.19 1.15-2.34 1.17-2.4-.03-.01-2.24-.86-2.26-3.41zM14.25 6.34c.59-.71.99-1.7.88-2.69-.85.03-1.88.57-2.49 1.28-.55.63-1.03 1.64-.9 2.61.95.07 1.92-.48 2.51-1.2z" />
    </svg>
  ),
  facebook: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path fill="#1877F2" d="M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.36c0-3 1.79-4.67 4.53-4.67 1.31 0 2.68.24 2.68.24v2.95h-1.51c-1.49 0-1.95.92-1.95 1.87V12h3.32l-.53 3.47h-2.79v8.38A12 12 0 0 0 24 12z" />
      <path fill="#fff" d="M16.67 15.47 17.2 12h-3.32V9.75c0-.95.46-1.87 1.95-1.87h1.51V4.93s-1.37-.24-2.68-.24c-2.74 0-4.53 1.66-4.53 4.67V12H7.08v3.47h3.04v8.38a12.1 12.1 0 0 0 3.76 0v-8.38z" />
    </svg>
  ),
};

// "Continue with Google / Apple / Facebook" buttons, shown above the email form.
export default function SocialSignIn({ next }) {
  const { t } = usePreferences();
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');

  async function go(provider) {
    setBusy(provider);
    setError('');
    try {
      // On success the browser leaves the page, so busy stays on until then.
      if (!(await signInWithProvider(provider, next))) {
        setError(t('auth.oauth.off', { name: NAMES[provider] }));
        setBusy(null);
      }
    } catch {
      setError(t('auth.err.generic'));
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-3">
      <Notice tone="error">{error}</Notice>
      {OAUTH_PROVIDERS.map((provider) => (
        <button key={provider} type="button" onClick={() => go(provider)} disabled={busy !== null}
          className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full border border-line bg-surface px-5 font-medium hover:bg-ink/5 disabled:opacity-60">
          {LOGOS[provider]}
          {busy === provider ? t('state.loading') : t('auth.oauth.continue', { name: NAMES[provider] })}
        </button>
      ))}
      <p className="flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {t('auth.or')}
      </p>
    </div>
  );
}
