import { applyCommand, DEMO_PASSWORD, DomainError, findUserByEmail, registerUser, reseedKeepingAccounts, seedDb, viewFor } from '../../shared/engine.js';
import { toDateStr } from '../../shared/time.js';
import { ApiError } from './errors';

const DB_KEY = 'careteam.local.db';
const USER_KEY = 'careteam.local.user';
const CHANNEL = 'careteam.local.changes';

const safe = {
  get: (k) => { try { return window.localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { window.localStorage.setItem(k, v); } catch { /* storage full or blocked */ } },
  del: (k) => { try { window.localStorage.removeItem(k); } catch { /* ignore */ } },
};

// Prototype-grade password check for the offline demo (salted SHA-256; not real security).
async function hash(password, salt = Math.random().toString(36).slice(2, 10)) {
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const buf = globalThis.crypto?.subtle ? await globalThis.crypto.subtle.digest('SHA-256', bytes) : bytes;
  return `${salt}$${Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}
const matches = async (password, stored) => (stored ? (await hash(password, stored.split('$')[0])) === stored : false);

async function freshStore() {
  const db = seedDb(toDateStr(new Date()));
  const secrets = {};
  for (const u of db.users) secrets[u.id] = await hash(DEMO_PASSWORD);
  return { db, secrets };
}

/**
 * The same domain engine the server uses, running in the browser and saved to localStorage.
 * This is what powers the static (GitHub Pages) build, so a reviewer needs no server.
 */
export function createLocalApi() {
  let channel = null;
  try { channel = new BroadcastChannel(CHANNEL); } catch { /* not supported */ }

  async function load() {
    let store = null;
    try { store = JSON.parse(safe.get(DB_KEY)); } catch { /* corrupt */ }
    if (!store?.db) {
      store = await freshStore();
      safe.set(DB_KEY, JSON.stringify(store));
      safe.del(USER_KEY);
    } else if (store.db.clock.date !== toDateStr(new Date())) {
      // The demo data is dated relative to the day it was created. On a new day, re-date it but keep
      // every account and everything people created, so they can still sign in with their details.
      store.db = reseedKeepingAccounts(store.db, toDateStr(new Date()));
      safe.set(DB_KEY, JSON.stringify(store));
    }
    return store;
  }
  const save = (store) => { safe.set(DB_KEY, JSON.stringify(store)); channel?.postMessage('change'); };
  const wrap = (fn) => {
    try { return fn(); } catch (e) {
      if (e instanceof DomainError) throw new ApiError(e.message, e.code, e.status);
      throw e;
    }
  };
  const currentUser = (store) => {
    const id = safe.get(USER_KEY);
    return id && store.db.users.some((u) => u.id === id) ? id : null;
  };

  return {
    mode: 'local',
    label: 'Demo mode: data is saved in this browser only',
    async restore() {
      const store = await load();
      const id = currentUser(store);
      return id ? viewFor(store.db, id) : null;
    },
    async login(email, password) {
      const store = await load();
      const user = findUserByEmail(store.db, email);
      if (!user || !(await matches(String(password ?? ''), store.secrets[user.id]))) throw new ApiError('That email and password do not match.', 'bad_credentials', 401);
      safe.set(USER_KEY, user.id);
      return viewFor(store.db, user.id);
    },
    async register({ password, ...fields }) {
      if (typeof password !== 'string' || password.length < 8) throw new ApiError('Use a password with at least 8 characters.', 'invalid', 400);
      const store = await load();
      const user = wrap(() => registerUser(store.db, fields));
      store.secrets[user.id] = await hash(password);
      save(store);
      safe.set(USER_KEY, user.id);
      return viewFor(store.db, user.id);
    },
    async logout() { safe.del(USER_KEY); },
    async refresh() {
      const store = await load();
      const id = currentUser(store);
      if (!id) throw new ApiError('Please sign in again.', 'unauthorized', 401);
      return viewFor(store.db, id);
    },
    async command(type, payload = {}) {
      const store = await load();
      const id = currentUser(store);
      if (!id) throw new ApiError('Please sign in again.', 'unauthorized', 401);
      const { data } = wrap(() => applyCommand(store.db, id, type, payload));
      save(store);
      return { data, state: viewFor(store.db, id) };
    },
    async resetDemo() {
      const old = await load();
      const fresh = await freshStore();
      const store = { db: reseedKeepingAccounts(old.db, toDateStr(new Date())), secrets: { ...old.secrets, ...fresh.secrets } };
      safe.set(DB_KEY, JSON.stringify(store));
      channel?.postMessage('change');
      return null;
    },
    /** Other tabs of the same browser share the data, so they sync instantly. */
    subscribe(onChange) {
      if (!channel) return () => {};
      const handler = () => onChange();
      channel.addEventListener('message', handler);
      return () => channel.removeEventListener('message', handler);
    },
  };
}
