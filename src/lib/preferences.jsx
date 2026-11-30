import { createContext, useContext, useEffect, useState } from 'react';
import { messages } from '../i18n/messages.js';

// Owns language and theme. Only an explicit user choice is saved; otherwise MN + OS theme.
const PreferencesContext = createContext(null);

function readStored(key, allowed) {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value) ? value : null;
  } catch {
    return null; // private mode or blocked storage
  }
}

function store(key, value) {
  try { localStorage.setItem(key, value); } catch { /* not persisted, still works this session */ }
}

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

export function PreferencesProvider({ children }) {
  const [lang, setLang] = useState(() => readStored('lang', ['mn', 'en']) ?? 'mn');
  const [theme, setTheme] = useState(() => readStored('theme', ['light', 'dark']));

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    // null = follow the OS; styles.css maps data-theme to the light/dark colour switches
    if (theme) document.documentElement.dataset.theme = theme;
    else delete document.documentElement.dataset.theme;
  }, [theme]);

  const value = {
    lang,
    isDark: theme ? theme === 'dark' : systemDark(),
    toggleLang() {
      const next = lang === 'mn' ? 'en' : 'mn';
      store('lang', next);
      setLang(next);
    },
    toggleTheme() {
      const next = (theme ? theme === 'dark' : systemDark()) ? 'light' : 'dark';
      store('theme', next);
      setTheme(next);
    },
    t(key, vars = {}) {
      const text = messages[lang][key] ?? key;
      return text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '');
    },
  };

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export const usePreferences = () => useContext(PreferencesContext);
