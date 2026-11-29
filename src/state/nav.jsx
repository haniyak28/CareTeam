import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const NavContext = createContext(null);
const TABS = ['home', 'calendar', 'tasks', 'updates', 'profile'];

/**
 * Tiny stack navigator. Every navigation pushes a browser-history entry holding the whole
 * stack, so the browser/phone Back button behaves like the in-app Back button.
 */
export function NavProvider({ children }) {
  const [stack, setStack] = useState(() => [{ name: 'welcome' }]);

  useEffect(() => {
    window.history.replaceState({ stack }, '');
    const onPop = (e) => {
      if (e.state?.stack) setStack(e.state.stack);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const commit = useCallback((next, replace = false) => {
    setStack(next);
    if (replace) window.history.replaceState({ stack: next }, '');
    else window.history.pushState({ stack: next }, '');
  }, []);

  const value = useMemo(() => {
    const top = stack[stack.length - 1];
    return {
      screen: top.name,
      params: top.params ?? {},
      depth: stack.length,
      isTab: TABS.includes(top.name),
      go: (name, params) => commit([...stack, { name, params }]),
      back: () => {
        if (stack.length > 1) window.history.back();
      },
      /** Go back to where the person came from; if there is no history (e.g. after a reload), go to `fallback`. */
      backOr: (fallback = 'home') => (stack.length > 1 ? window.history.back() : commit([{ name: fallback }])),
      /** Switch to a top-level tab (or reset to any root screen). */
      reset: (name, params) => commit([{ name, params }]),
      /** Replace the whole stack, e.g. replaceAll([{ name: 'home' }, { name: 'task', params }]). */
      replaceAll: (entries) => commit(entries),
      /** Replace the current screen without growing history. */
      replace: (name, params) => commit([...stack.slice(0, -1), { name, params }], true),
    };
  }, [stack, commit]);

  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export const useNav = () => useContext(NavContext);
export { TABS };
