import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/index.js';

let app, base;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'careteam-'));

before(async () => {
  app = await createApp({ dbFile: path.join(tmp, 't.db'), staticDir: path.join(tmp, 'none') });
  base = `http://localhost:${await app.listen(0)}`;
});
after(async () => { await app.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

const call = async (method, url, { token, body } = {}) => {
  const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, json: await res.json().catch(() => ({})) };
};
const login = async (who) => (await call('POST', '/api/auth/login', { body: { email: `${who}@careteam.app`, password: 'careteam' } })).json.token;

test('health reports the storage engine', async () => {
  const { status, json } = await call('GET', '/api/health');
  assert.equal(status, 200);
  assert.ok(['sqlite', 'json'].includes(json.store));
});

test('login rejects a wrong password and protects the API', async () => {
  assert.equal((await call('POST', '/api/auth/login', { body: { email: 'sarah@careteam.app', password: 'nope-nope' } })).status, 401);
  assert.equal((await call('GET', '/api/state')).status, 401);
  assert.equal((await call('POST', '/api/tasks/t_rx/assign', { body: { assigneeId: 'u_ahmed' } })).status, 401);
});

test('two caregivers: Sarah assigns, Ahmed sees it, completes it, Sarah sees the result', async () => {
  const sarah = await login('sarah');
  const ahmed = await login('ahmed');
  const assign = await call('POST', '/api/tasks/t_rx/assign', { token: sarah, body: { assigneeId: 'u_ahmed' } });
  assert.equal(assign.status, 200);
  const seen = (await call('GET', '/api/state', { token: ahmed })).json.state;
  assert.equal(seen.tasks.find((t) => t.id === 't_rx').assigneeId, 'u_ahmed');
  assert.ok(seen.notifications.some((n) => /assigned you/.test(n.text)));
  const done = await call('POST', '/api/tasks/t_rx/complete', { token: ahmed, body: { note: 'Collected both refills.', share: true } });
  assert.match(done.json.data.summary, /^Done: Ahmed/);
  const back = (await call('GET', '/api/state', { token: sarah })).json.state;
  assert.equal(back.tasks.find((t) => t.id === 't_rx').state, 'done');
  assert.equal(back.updates[0].body, 'Collected both refills.');
});

test('domain errors come back as clean JSON with the right status', async () => {
  const emily = await login('emily');
  const forbidden = await call('POST', '/api/tasks', { token: emily, body: { dependentId: 'd_lily', title: 'x', date: '2026-06-16', time: '10:00' } });
  assert.equal(forbidden.status, 403);
  const invalid = await call('POST', '/api/tasks', { token: emily, body: { dependentId: 'd_robert', title: '', date: '2026-06-16', time: '10:00' } });
  assert.equal(invalid.status, 400);
  assert.match(invalid.json.error.message, /Title is required/);
  assert.equal((await call('GET', '/api/nope', { token: emily })).status, 404);
});

test('register with an invite code joins the circle; sessions survive; logout ends them', async () => {
  const bad = await call('POST', '/api/auth/register', { body: { name: 'Pat Lee', email: 'pat@example.com', password: 'short' } });
  assert.equal(bad.status, 400);
  const reg = await call('POST', '/api/auth/register', { body: { name: 'Pat Lee', email: 'pat@example.com', password: 'longenough1', inviteCode: 'robert26' } });
  assert.equal(reg.status, 201);
  assert.deepEqual(reg.json.state.dependents.map((d) => d.first), ['Robert']);
  const token = reg.json.token;
  assert.equal((await call('GET', '/api/state', { token })).status, 200);
  await call('POST', '/api/auth/logout', { token });
  assert.equal((await call('GET', '/api/state', { token })).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { body: { email: 'pat@example.com', password: 'longenough1' } })).status, 200);
});

test('data persists across a server restart', async () => {
  const sarah = await login('sarah');
  await call('POST', '/api/updates', { token: sarah, body: { dependentId: 'd_robert', text: 'Persistence check', important: true } });
  await app.close();
  app = await createApp({ dbFile: path.join(tmp, 't.db'), staticDir: path.join(tmp, 'none') });
  base = `http://localhost:${await app.listen(0)}`;
  const again = await login('sarah');
  const state = (await call('GET', '/api/state', { token: again })).json.state;
  assert.ok(state.updates.some((u) => u.body === 'Persistence check' && u.important));
});

test('live updates: an SSE client is told when someone else changes something', async () => {
  const sarah = await login('sarah');
  const ahmed = await login('ahmed');
  const ctl = new AbortController();
  const res = await fetch(`${base}/api/stream?token=${ahmed}`, { signal: ctl.signal });
  assert.equal(res.headers.get('content-type'), 'text/event-stream');
  const reader = res.body.getReader();
  const got = new Promise(async (resolve) => {
    let buf = '';
    for (;;) { const { value } = await reader.read(); buf += new TextDecoder().decode(value); if (buf.includes('event: change')) return resolve(true); }
  });
  await call('POST', '/api/updates', { token: sarah, body: { dependentId: 'd_robert', text: 'Live!' } });
  assert.equal(await Promise.race([got, new Promise((r) => setTimeout(() => r(false), 3000))]), true);
  ctl.abort();
});

test('demo reset restores the seed data', async () => {
  const sarah = await login('sarah');
  await call('POST', '/api/demo/reset', { token: sarah });
  const state = (await call('GET', '/api/state', { token: await login('sarah') })).json.state;
  assert.equal(state.tasks.find((t) => t.id === 't_rx').assigneeId, null);
});
