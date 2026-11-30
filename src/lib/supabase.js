import { createClient } from '@supabase/supabase-js';

// import.meta.env is undefined when node --test imports this file.
const env = import.meta.env ?? {};
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;

// null when .env.local is missing, so pages can show a setup message instead of crashing.
export const supabase = url && key ? createClient(url, key) : null;
// Public values (VITE_), used to read the project's public auth settings.
export const supabaseConfig = { url, key };
