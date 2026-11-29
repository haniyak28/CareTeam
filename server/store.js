// Persistence for the CareTeam server.
// Uses Node's built-in SQLite (node:sqlite, Node >= 22.5). If it is unavailable the server
// falls back to a JSON file so the prototype still runs. Same interface either way.

import fs from 'node:fs';
import path from 'node:path';

const COLLECTIONS = ['users', 'credentials', 'dependents', 'tasks', 'updates', 'notifications'];
const OBJECTS = ['availability', 'clock'];

export async function openStore(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  try {
    const { DatabaseSync } = await import('node:sqlite');
    return sqliteStore(new DatabaseSync(file));
  } catch (e) {
    console.warn(`[store] SQLite unavailable (${e.code ?? e.message}); using a JSON file instead.`);
    return jsonStore(file.replace(/\.db$/, '') + '.json');
  }
}

function sqliteStore(db) {
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  for (const c of COLLECTIONS) {
    db.exec(`CREATE TABLE IF NOT EXISTS ${c} (pos INTEGER NOT NULL, id TEXT PRIMARY KEY, data TEXT NOT NULL)`);
  }
  db.exec(`CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS secrets (user_id TEXT PRIMARY KEY, hash TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at INTEGER NOT NULL);`);

  const writeCollection = (name, rows) => {
    db.prepare(`DELETE FROM ${name}`).run();
    const ins = db.prepare(`INSERT INTO ${name} (pos, id, data) VALUES (?, ?, ?)`);
    rows.forEach((r, i) => ins.run(i, r.id ?? r.userId, JSON.stringify(r)));
  };
  const tx = (fn) => {
    db.exec('BEGIN');
    try { fn(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
  };

  return {
    kind: 'sqlite',
    load() {
      const kv = (k) => db.prepare('SELECT value FROM kv WHERE key = ?').get(k)?.value;
      if (!kv('clock')) return null;
      const out = {};
      for (const c of COLLECTIONS) out[c] = db.prepare(`SELECT data FROM ${c} ORDER BY pos`).all().map((r) => JSON.parse(r.data));
      for (const o of OBJECTS) out[o] = JSON.parse(kv(o) ?? '{}');
      return out;
    },
    save(data, touched = [...COLLECTIONS, ...OBJECTS]) {
      tx(() => {
        for (const t of touched) {
          if (COLLECTIONS.includes(t)) writeCollection(t, data[t]);
          else if (OBJECTS.includes(t)) db.prepare('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)').run(t, JSON.stringify(data[t]));
        }
      });
    },
    replaceAll(data) { tx(() => { for (const c of COLLECTIONS) writeCollection(c, data[c]); for (const o of OBJECTS) db.prepare('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)').run(o, JSON.stringify(data[o])); }); },
    getSecret: (userId) => db.prepare('SELECT hash FROM secrets WHERE user_id = ?').get(userId)?.hash,
    setSecret: (userId, hash) => db.prepare('INSERT OR REPLACE INTO secrets (user_id, hash) VALUES (?, ?)').run(userId, hash),
    createSession: (token, userId) => db.prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)').run(token, userId, Date.now()),
    sessionUser: (token) => db.prepare('SELECT user_id FROM sessions WHERE token = ?').get(token)?.user_id,
    deleteSession: (token) => db.prepare('DELETE FROM sessions WHERE token = ?').run(token),
    close: () => db.close(),
  };
}

function jsonStore(file) {
  let state = { data: null, secrets: {}, sessions: {} };
  try { state = { ...state, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch { /* first run */ }
  const flush = () => fs.writeFileSync(file, JSON.stringify(state));
  return {
    kind: 'json',
    load: () => state.data,
    save(data) { state.data = JSON.parse(JSON.stringify(data)); flush(); },
    replaceAll(data) { state.data = JSON.parse(JSON.stringify(data)); flush(); },
    getSecret: (id) => state.secrets[id],
    setSecret(id, hash) { state.secrets[id] = hash; flush(); },
    createSession(token, userId) { state.sessions[token] = userId; flush(); },
    sessionUser: (token) => state.sessions[token],
    deleteSession(token) { delete state.sessions[token]; flush(); },
    close() {},
  };
}
