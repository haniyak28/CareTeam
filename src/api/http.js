import { ENDPOINTS, buildPath } from '../../shared/endpoints.js';
import { ApiError } from './errors';

const TOKEN_KEY = 'careteam.token';
const read = () => { try { return window.localStorage.getItem(TOKEN_KEY); } catch { return null; } };
const write = (v) => { try { v ? window.localStorage.setItem(TOKEN_KEY, v) : window.localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } };

/** Talks to the CareTeam server (server/index.js) over REST + Server-Sent Events. */
export function createHttpApi(base = '') {
  let token = read();

  async function request(method, path, body) {
    let res;
    try {
      res = await fetch(base + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError('We can’t reach the CareTeam server. Check your connection and try again.', 'network');
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && token && !path.startsWith('/api/auth/')) { token = null; write(null); }
      throw new ApiError(json.error?.message ?? 'Something went wrong. Please try again.', json.error?.code ?? 'error', res.status);
    }
    return json;
  }

  const adopt = ({ token: t, state }) => { token = t; write(t); return state; };

  return {
    mode: 'remote',
    label: 'Connected to the CareTeam server',
    async restore() {
      if (!token) return null;
      try { return (await request('GET', '/api/state')).state; } catch (e) { if (e.code === 'network') throw e; return null; }
    },
    async login(email, password) { return adopt(await request('POST', '/api/auth/login', { email, password })); },
    async register(fields) { return adopt(await request('POST', '/api/auth/register', fields)); },
    async logout() { try { await request('POST', '/api/auth/logout'); } finally { token = null; write(null); } },
    async refresh() { return (await request('GET', '/api/state')).state; },
    async command(type, payload = {}) {
      const [method, template] = ENDPOINTS[type];
      return request(method, buildPath(template, payload), method === 'GET' ? undefined : payload);
    },
    async resetDemo() { await request('POST', '/api/demo/reset'); return null; },
    /** Calls onChange whenever anyone in the system changes data. Returns an unsubscribe function. */
    subscribe(onChange, onStatus) {
      if (!token || typeof EventSource === 'undefined') return () => {};
      const es = new EventSource(`${base}/api/stream?token=${encodeURIComponent(token)}`);
      es.addEventListener('change', () => onChange());
      es.onopen = () => onStatus?.('online');
      es.onerror = () => onStatus?.('offline');
      return () => es.close();
    },
  };
}
