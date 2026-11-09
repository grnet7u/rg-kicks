import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Link } from 'react-router';
import { usePreferences } from '../lib/preferences.jsx';
import Icon from './Icon.jsx';

// Short message boxes for completed actions ("Added to cart", "Saved"). Errors that need a fix
// stay inline next to the form (Notice), because a toast disappears.
const ToastContext = createContext(() => {});
const TIMEOUT_MS = 4500;

export function ToastProvider({ children }) {
  const { t } = usePreferences();
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((all) => all.filter((x) => x.id !== id)), []);
  // toast('Saved') or toast('Added', { tone: 'error', action: { label, to } })
  const toast = useCallback((text, { tone = 'info', action } = {}) => {
    const id = nextId.current++;
    setToasts((all) => [...all.slice(-2), { id, text, tone, action }]);
    setTimeout(() => dismiss(id), TIMEOUT_MS);
  }, [dismiss]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 sm:bottom-6 grid justify-items-center gap-2 sm:inset-x-auto sm:left-6 sm:justify-items-start">
        {toasts.map((x) => (
          <div key={x.id} role={x.tone === 'error' ? 'alert' : 'status'}
            className="glass-strong pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl p-3 pl-4 text-sm shadow-xl motion-safe:animate-[toast-in_200ms_ease-out]">
            <Icon name={x.tone === 'error' ? 'alert' : 'check'} />
            <span className="flex-1">
              {x.text}
              {x.action && <> <Link to={x.action.to} onClick={() => dismiss(x.id)} className="font-semibold underline">{x.action.label}</Link></>}
            </span>
            <button type="button" onClick={() => dismiss(x.id)} className="grid size-9 place-items-center rounded-full hover:bg-ink/10">
              <Icon name="x" label={t('toast.close')} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
