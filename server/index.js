// CareTeam API server. Zero runtime dependencies: Node's http, crypto and SQLite.
//
//   node server/index.js            -> http://localhost:3001  (API + built app from ./dist)
//
// Environment: PORT, DB_FILE (default data/careteam.db), CORS_ORIGIN, DEMO=0 to disable /api/demo/reset.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { applyCommand, DomainError, DEMO_PASSWORD, findUserByEmail, registerUser, reseedKeepingAccounts, seedDb, viewFor } from '../shared/engine.js';
import { matchEndpoint } from '../shared/endpoints.js';
import { toDateStr } from '../shared/time.js';
import { openStore } from './store.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ico': 'image/x-icon', '.map': 'application/json' };

// ---- passwords: scrypt with a per-user salt
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `scrypt$${salt}$${crypto.scryptSync(password, salt, 32).toString('hex')}`;
}
export function verifyPassword(password, stored) {
  const [scheme, salt, hash] = String(stored ?? '').split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = crypto.scryptSync(password, salt, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function createApp({ dbFile = path.join(ROOT, 'data', 'careteam.db'), staticDir = path.join(ROOT, 'dist'), demo = process.env.DEMO !== '0', corsOrigin = process.env.CORS_ORIGIN } = {}) {
  const store = await openStore(dbFile);
  let db = store.load();

  function seedAll() {
    // Reset demo data, but keep accounts that people created (and what they own).
    db = reseedKeepingAccounts(db, toDateStr(new Date()));
    store.replaceAll(db);
    for (const u of db.users.filter((x) => ['u_sarah', 'u_ahmed', 'u_emily'].includes(x.id))) store.setSecret(u.id, hashPassword(DEMO_PASSWORD));
  }
  if (!db) seedAll();

  // ---- live updates (Server-Sent Events): clients refetch their own view on every change
  const streams = new Set();
  const broadcast = () => { for (const res of streams) res.write('event: change\ndata: {}\n\n'); };
  const heartbeat = setInterval(() => { for (const res of streams) res.write(': keep-alive\n\n'); }, 25000);
  heartbeat.unref();

  // ---- very small login throttle
  const attempts = new Map();
  const throttled = (key) => (attempts.get(key)?.filter((t) => Date.now() - t < 15 * 60000).length ?? 0) >= 10;
  const noteFailure = (key) => attempts.set(key, [...(attempts.get(key) ?? []).filter((t) => Date.now() - t < 15 * 60000), Date.now()]);

  const send = (res, status, body, headers = {}) => {
    const payload = body === undefined ? '' : JSON.stringify(body);
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
    res.end(payload);
  };
  const readBody = (req) => new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 100_000) { reject(new DomainError('too_large', 'That request is too large.', 413)); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(new DomainError('bad_json', 'The request body is not valid JSON.', 400)); }
    });
    req.on('error', reject);
  });
  const tokenOf = (req, url) => (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : url.searchParams.get('token'));
  const authUser = (req, url) => {
    const token = tokenOf(req, url);
    const userId = token && store.sessionUser(token);
    if (!userId || !db.users.some((u) => u.id === userId)) throw new DomainError('unauthorized', 'Please sign in to continue.', 401);
    return { token, userId };
  };
  const startSession = (userId) => {
    const token = crypto.randomBytes(32).toString('hex');
    store.createSession(token, userId);
    return token;
  };

  async function handleApi(req, res, url) {
    const { pathname } = url;
    const method = req.method;

    if (method === 'GET' && pathname === '/api/health') return send(res, 200, { ok: true, store: store.kind, time: new Date().toISOString() });

    if (method === 'POST' && pathname === '/api/auth/login') {
      const { email, password } = await readBody(req);
      const key = `${req.socket.remoteAddress}|${String(email).toLowerCase()}`;
      if (throttled(key)) throw new DomainError('rate_limited', 'Too many attempts. Please wait a few minutes and try again.', 429);
      const user = findUserByEmail(db, email);
      if (!user || !verifyPassword(String(password ?? ''), store.getSecret(user.id))) {
        noteFailure(key);
        throw new DomainError('bad_credentials', 'That email and password do not match.', 401);
      }
      const token = startSession(user.id);
      return send(res, 200, { token, state: viewFor(db, user.id) });
    }

    if (method === 'POST' && pathname === '/api/auth/register') {
      const { name, email, password, inviteCode } = await readBody(req);
      if (typeof password !== 'string' || password.length < 8) throw new DomainError('invalid', 'Use a password with at least 8 characters.');
      const user = registerUser(db, { name, email, inviteCode });
      store.save(db);
      store.setSecret(user.id, hashPassword(password));
      const token = startSession(user.id);
      broadcast();
      return send(res, 201, { token, state: viewFor(db, user.id) });
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
      const { token } = authUser(req, url);
      store.deleteSession(token);
      return send(res, 200, { ok: true });
    }

    if (method === 'GET' && pathname === '/api/state') {
      const { userId } = authUser(req, url);
      return send(res, 200, { state: viewFor(db, userId) });
    }

    if (method === 'GET' && pathname === '/api/stream') {
      authUser(req, url);
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin } : {}) });
      res.write('retry: 3000\n\n');
      streams.add(res);
      req.on('close', () => streams.delete(res));
      return undefined;
    }

    if (method === 'POST' && pathname === '/api/demo/reset') {
      if (!demo) throw new DomainError('forbidden', 'Demo reset is disabled on this server.', 403);
      authUser(req, url);
      seedAll();
      broadcast();
      return send(res, 200, { ok: true });
    }

    const hit = matchEndpoint(method, pathname);
    if (hit) {
      const { userId } = authUser(req, url);
      const body = method === 'GET' ? {} : await readBody(req);
      const payload = { ...body, ...hit.params };
      const { data, touched } = applyCommand(db, userId, hit.type, payload);
      store.save(db, touched);
      broadcast();
      return send(res, 200, { data, state: viewFor(db, userId) });
    }

    throw new DomainError('not_found', 'No such endpoint.', 404);
  }

  function serveStatic(req, res, url) {
    if (!fs.existsSync(staticDir)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('CareTeam API is running. Build the app with "npm run build" to serve it from here.');
    }
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    let file = path.normalize(path.join(staticDir, rel));
    if (!file.startsWith(staticDir)) { res.writeHead(403); return res.end(); }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(staticDir, 'index.html'); // SPA fallback
    const ext = path.extname(file);
    res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600' });
    return fs.createReadStream(file).pipe(res);
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    if (corsOrigin) {
      res.setHeader('Access-Control-Allow-Origin', corsOrigin);
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
      if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    }
    try {
      if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
      return serveStatic(req, res, url);
    } catch (e) {
      if (e instanceof DomainError) return send(res, e.status, { error: { code: e.code, message: e.message } });
      console.error('[server]', e);
      return send(res, 500, { error: { code: 'server_error', message: 'Something went wrong on our side. Please try again.' } });
    }
  });

  return {
    server,
    store,
    listen: (port = 3001) => new Promise((resolve) => server.listen(port, () => resolve(server.address().port))),
    close: () => new Promise((resolve) => { for (const r of streams) r.end(); streams.clear(); server.close(() => { store.close(); resolve(); }); }),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const app = await createApp({ dbFile: process.env.DB_FILE });
  const port = await app.listen(Number(process.env.PORT) || 3001);
  console.log(`CareTeam API listening on http://localhost:${port}  (storage: ${app.store.kind})`);
  console.log('Demo sign-ins: sarah@careteam.app, ahmed@careteam.app, emily@careteam.app  (password: careteam)');
}
