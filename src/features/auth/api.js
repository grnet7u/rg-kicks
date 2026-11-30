import { supabase, supabaseConfig } from '../../lib/supabase.js';

const origin = () => window.location.origin;

// Map Supabase auth error codes to message keys; anything else gets a generic message.
const KNOWN = ['invalid_credentials', 'email_not_confirmed', 'user_already_exists', 'weak_password', 'over_email_send_rate_limit', 'same_password'];
export const errorKey = (error) => `auth.err.${KNOWN.includes(error?.code) ? error.code : 'generic'}`;

// Only same-site paths after sign-in; blocks open redirects like //evil.com or https://…
export const safeNext = (next) => (typeof next === 'string' && /^\/(?![/\\])/.test(next) ? next : '/account');

// Same rule as the profiles.phone check in the migration.
export const validPhone = (phone) => phone === '' || /^\+?[0-9]{8,12}$/.test(phone);

async function run(promise) {
  const { data, error } = await promise;
  if (error) throw error;
  return data;
}

export const signIn = (email, password) => run(supabase.auth.signInWithPassword({ email, password }));
export const signOut = () => run(supabase.auth.signOut());

export const OAUTH_PROVIDERS = ['google', 'apple', 'facebook'];

// Social sign-in: the browser leaves for Google/Apple/Facebook and comes back to `next`, where
// supabase-js finishes the session. Returns false when the provider is switched off in Supabase
// (Dashboard → Authentication → Providers), so the page can say so instead of opening a raw error.
export async function signInWithProvider(provider, next) {
  const res = await fetch(`${supabaseConfig.url}/auth/v1/settings`, { headers: { apikey: supabaseConfig.key } });
  const settings = res.ok ? await res.json() : null;
  if (!settings?.external?.[provider]) return false;
  await run(supabase.auth.signInWithOAuth({ provider, options: { redirectTo: `${origin()}${safeNext(next)}` } }));
  return true;
}

export async function signUp(email, password) {
  const data = await run(supabase.auth.signUp({
    email, password, options: { emailRedirectTo: `${origin()}/account` },
  }));
  // With confirmations on, an existing email returns a user with no identities instead of an error.
  if (data.user?.identities?.length === 0) throw { code: 'user_already_exists' };
  return data;
}

export const requestReset = (email) => run(supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin()}/reset-password` }));
export const updatePassword = (password) => run(supabase.auth.updateUser({ password }));

export async function fetchProfile(userId) {
  return run(supabase.from('profiles').select('full_name, phone').eq('id', userId).single());
}

export async function saveProfile(userId, { full_name, phone }) {
  return run(supabase.from('profiles').update({ full_name, phone }).eq('id', userId).select().single());
}
