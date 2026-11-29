import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createApi } from '../api';
import { setClock, stampLabel } from '../lib/time';
import { blankDraft } from '../lib/drafts';

const StoreContext = createContext(null);
const TEXT_SIZES = { normal: '100%', large: '118%', xlarge: '136%' };
const ls = {
  get: (k) => { try { return window.localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { window.localStorage.setItem(k, v); } catch { /* ignore */ } },
};
let toastSeq = 0;

export function StoreProvider({ children }) {
  const apiRef = useRef(null);
  const seen = useRef(new Set());
  const [phase, setPhase] = useState('booting'); // booting | ready | failed
  const [snap, setSnapState] = useState(null);
  const [toast, setToast] = useState(null);
  const [depId, setDepIdState] = useState(() => ls.get('careteam.dependent'));
  const [draft, setDraftState] = useState(null);
  const [online, setOnline] = useState(true);
  const [textSize, setTextSizeState] = useState(() => (TEXT_SIZES[ls.get('careteam-text-size')] ? ls.get('careteam-text-size') : 'normal'));
  const [, setTick] = useState(0);

  useEffect(() => { document.documentElement.style.fontSize = TEXT_SIZES[textSize]; }, [textSize]);
  useEffect(() => { const id = setInterval(() => setTick((t) => t + 1), 30000); return () => clearInterval(id); }, []);

  const say = useCallback((text, opts = {}) => setToast({ id: ++toastSeq, text, tone: 'ok', ...opts }), []);
  const dismissToast = useCallback(() => setToast(null), []);

  /** Store a fresh snapshot; optionally announce notifications that arrived from other people. */
  const adopt = useCallback((next, { announce = false } = {}) => {
    if (next) {
      setClock(next.clock);
      const fresh = next.notifications.filter((n) => !n.read && !seen.current.has(n.id));
      next.notifications.forEach((n) => seen.current.add(n.id));
      if (announce && fresh.length) say(fresh[0].text, { tone: 'info' });
    } else seen.current = new Set();
    setSnapState(next);
  }, [say]);

  // ---- boot: choose server or in-browser backend, restore the session
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const api = await createApi();
        apiRef.current = api;
        const restored = await api.restore();
        if (!alive) return;
        adopt(restored);
        setPhase('ready');
      } catch (e) {
        if (alive) setPhase('failed');
      }
    })();
    return () => { alive = false; };
  }, [adopt]);

  // ---- live sync while signed in
  const userId = snap?.me.id;
  useEffect(() => {
    const api = apiRef.current;
    if (!userId || !api) return undefined;
    let timer;
    const onChange = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try { adopt(await api.refresh(), { announce: true }); setOnline(true); } catch (e) { if (e.status === 401) adopt(null); }
      }, 150);
    };
    const stop = api.subscribe(onChange, (s) => { setOnline(s === 'online'); if (s === 'online') onChange(); });
    return () => { clearTimeout(timer); stop(); };
  }, [userId, adopt]);

  const api = () => apiRef.current;

  const signIn = useCallback(async (email, password) => {
    try { adopt(await api().login(email, password)); return { ok: true }; } catch (e) { return { ok: false, error: e.message }; }
  }, [adopt]);
  const signUp = useCallback(async (fields) => {
    try { adopt(await api().register(fields)); return { ok: true }; } catch (e) { return { ok: false, error: e.message }; }
  }, [adopt]);
  const signOut = useCallback(async () => {
    try { await api().logout(); } catch { /* already gone */ }
    adopt(null); setDraftState(null); setToast(null);
  }, [adopt]);

  /** Run a backend command. Never throws: resolves { ok, data, error }. Errors are shown as a toast. */
  const run = useCallback(async (type, payload, { success, undo } = {}) => {
    try {
      const { data, state } = await api().command(type, payload);
      adopt(state);
      if (success) {
        const text = typeof success === 'function' ? success(data) : success;
        say(text, undo ? { action: { label: 'Undo', run: undo(data) }, duration: 12000 } : {});
      }
      return { ok: true, data };
    } catch (e) {
      if (e.status === 401) { adopt(null); say('Your session ended. Please sign in again.', { tone: 'error' }); }
      else say(e.message, { tone: 'error' });
      return { ok: false, error: e.message };
    }
  }, [adopt, say]);

  const resetDemo = useCallback(async () => {
    try { await api().resetDemo(); adopt(await api().refresh()); say('Demo data reset.'); } catch (e) { say(e.message, { tone: 'error' }); }
  }, [adopt, say]);

  const switchUser = useCallback(async (email) => {
    const res = await signIn(email, 'careteam');
    if (!res.ok) say(res.error, { tone: 'error' });
    return res;
  }, [signIn, say]);

  const setDependentId = useCallback((id) => { setDepIdState(id); ls.set('careteam.dependent', id); }, []);
  const dependent = snap?.dependents.find((d) => d.id === depId) ?? snap?.dependents[0] ?? null;
  const depRef = useRef(dependent);
  depRef.current = dependent;

  const setDraft = useCallback((patch) => setDraftState((d) => (patch === null ? null : { ...(d ?? blankDraft()), ...patch })), []);
  /** Start a fresh task draft for the care space being viewed (optionally pre-filled, e.g. with a date). */
  const newTask = useCallback((patch = {}) => setDraftState({ ...blankDraft(), dependentId: depRef.current?.id ?? null, ...patch }), []);
  const setTextSize = useCallback((v) => { setTextSizeState(v); ls.set('careteam-text-size', v); }, []);

  const value = useMemo(() => ({
    phase, mode: apiRef.current?.mode, modeLabel: apiRef.current?.label, online,
    snap, me: snap?.me ?? null, dependent, setDependentId,
    toast, say, dismissToast, draft, setDraft, newTask, textSize, setTextSize,
    signIn, signUp, signOut, run, resetDemo, switchUser, stampLabel,
  }), [phase, online, snap, dependent, setDependentId, toast, say, dismissToast, draft, setDraft, newTask, textSize, setTextSize, signIn, signUp, signOut, run, resetDemo, switchUser]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
