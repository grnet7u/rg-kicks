import { useCallback, useEffect, useState } from 'react';

// Runs load() when key changes. A response that arrives after key changed is ignored (no stale results).
export function useAsync(load, key) {
  const [state, setState] = useState({ status: 'loading', data: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState((s) => ({ status: 'loading', data: s.data }));
    load().then(
      (data) => current && setState({ status: 'ready', data }),
      (error) => {
        if (!current) return;
        console.error(error);
        setState({ status: 'error', data: null });
      },
    );
    return () => { current = false; };
    // load is recreated each render; key + attempt decide when to refetch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}
