import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCommand, availabilityFor, busyBlocks, DomainError, freeAt, taskSpan, windowsMinusBlocks, registerUser, seedDb, taskStatus, viewFor } from '../shared/engine.js';
import { clockNow } from '../shared/time.js';

const TODAY = '2026-06-16';
const NOW = Date.UTC(2026, 5, 16, 14, 0);
const fresh = () => seedDb(TODAY, NOW);
const run = (db, who, type, payload) => applyCommand(db, `u_${who}`, type, payload, NOW);
const throwsCode = (fn, code) => assert.throws(fn, (e) => e instanceof DomainError && e.code === code);

test('seed: dental checkup is overdue, prescription pickup is unassigned', () => {
  const db = fresh();
  const now = clockNow(db.clock, NOW);
  const status = (id) => taskStatus(db.tasks.find((t) => t.id === id), now);
  assert.equal(status('t_dental'), 'overdue');
  assert.equal(status('t_rx'), 'unassigned');
  assert.equal(status('t_meds'), 'completed');
});

test('availability: Ahmed is free at 5 PM, Sarah and Emily are not', () => {
  const db = fresh();
  assert.equal(freeAt(db, 'u_ahmed', TODAY, '17:00'), 'free');
  assert.equal(freeAt(db, 'u_sarah', TODAY, '17:00'), 'busy');
  assert.equal(freeAt(db, 'u_emily', TODAY, '17:00'), 'busy');
  assert.equal(freeAt(db, 'u_emily', '2030-01-01', '17:00'), 'unknown');
});

test('assign: status changes immediately and the assignee is notified', () => {
  const db = fresh();
  run(db, 'sarah', 'assignTask', { id: 't_rx', assigneeId: 'u_ahmed' });
  const task = db.tasks.find((t) => t.id === 't_rx');
  assert.equal(task.assigneeId, 'u_ahmed');
  assert.equal(taskStatus(task, clockNow(db.clock, NOW)), 'upcoming');
  const inbox = viewFor(db, 'u_ahmed', NOW).notifications;
  assert.equal(inbox.length, 1);
  assert.match(inbox[0].text, /Sarah assigned you/);
  assert.match(db.updates[0].body, /Ahmed is free 4:00 PM to 5:00 PM/);
});

test('assign: cannot assign someone outside the care circle', () => {
  const db = fresh();
  throwsCode(() => run(db, 'sarah', 'assignTask', { id: 't_school', assigneeId: 'u_emily' }), 'invalid');
});

test('complete: records who and when, shares the note, and can be undone by the same person', () => {
  const db = fresh();
  run(db, 'sarah', 'assignTask', { id: 't_rx', assigneeId: 'u_ahmed' });
  const { data } = run(db, 'ahmed', 'completeTask', { id: 't_rx', note: 'Collected both refills.', share: true });
  assert.match(data.summary, /^Done: Ahmed, /);
  const task = db.tasks.find((t) => t.id === 't_rx');
  assert.equal(task.state, 'done');
  assert.equal(task.completedBy, 'u_ahmed');
  assert.equal(db.updates[0].body, 'Collected both refills.');
  throwsCode(() => run(db, 'sarah', 'undoComplete', { id: 't_rx' }), 'forbidden');
  run(db, 'ahmed', 'undoComplete', { id: 't_rx' });
  assert.equal(task.state, 'todo');
  assert.ok(!db.updates.some((u) => u.id === task.completionUpdateId && u.kind === 'completed' && u.taskId === 't_rx'));
});

test('complete: not shared means the feed entry has no note', () => {
  const db = fresh();
  run(db, 'sarah', 'completeTask', { id: 't_checkin', note: 'private', share: false });
  assert.equal(db.updates[0].body, '');
  assert.equal(db.tasks.find((t) => t.id === 't_checkin').handoffNote, 'private');
});

test('cover request: only the owner can ask; others can take over; requester is told', () => {
  const db = fresh();
  throwsCode(() => run(db, 'ahmed', 'requestCover', { id: 't_physio' }), 'forbidden');
  run(db, 'sarah', 'requestCover', { id: 't_physio', reason: 'Sick today' });
  const task = db.tasks.find((t) => t.id === 't_physio');
  assert.equal(taskStatus(task, clockNow(db.clock, NOW)), 'cover');
  assert.ok(viewFor(db, 'u_emily', NOW).notifications.some((n) => n.kind === 'cover'));
  run(db, 'emily', 'claimTask', { id: 't_physio' });
  assert.equal(task.assigneeId, 'u_emily');
  assert.equal(task.coverRequest, null);
  assert.ok(viewFor(db, 'u_sarah', NOW).notifications.some((n) => /will cover/.test(n.text)));
});

test('claim: cannot take a task someone else already owns', () => {
  const db = fresh();
  throwsCode(() => run(db, 'ahmed', 'claimTask', { id: 't_physio' }), 'conflict');
  run(db, 'ahmed', 'claimTask', { id: 't_rx' });
  assert.equal(db.tasks.find((t) => t.id === 't_rx').assigneeId, 'u_ahmed');
});

test('privacy: Emily cannot see or touch Lily’s care space', () => {
  const db = fresh();
  const v = viewFor(db, 'u_emily', NOW);
  assert.deepEqual(v.dependents.map((d) => d.id), ['d_robert']);
  assert.ok(v.tasks.every((t) => t.dependentId === 'd_robert'));
  throwsCode(() => run(db, 'emily', 'addTask', { dependentId: 'd_lily', title: 'x', date: TODAY, time: '10:00' }), 'forbidden');
  throwsCode(() => run(db, 'emily', 'completeTask', { id: 't_school' }), 'forbidden');
});

test('validation: task needs a title, a real date and a real time', () => {
  const db = fresh();
  const base = { dependentId: 'd_robert', title: 'Walk', date: TODAY, time: '10:00' };
  throwsCode(() => run(db, 'sarah', 'addTask', { ...base, title: '  ' }), 'invalid');
  throwsCode(() => run(db, 'sarah', 'addTask', { ...base, date: '16/06/2026' }), 'invalid');
  throwsCode(() => run(db, 'sarah', 'addTask', { ...base, time: '25:99' }), 'invalid');
  const { data } = run(db, 'sarah', 'addTask', base);
  assert.ok(db.tasks.some((t) => t.id === data.id));
});

test('availability windows are validated, sorted and saved per day', () => {
  const db = fresh();
  throwsCode(() => run(db, 'sarah', 'setAvailability', { date: TODAY, windows: [{ from: '10:00', to: '09:00' }] }), 'invalid');
  throwsCode(() => run(db, 'sarah', 'setAvailability', { date: TODAY, windows: [{ from: '09:00', to: '12:00' }, { from: '11:00', to: '13:00' }] }), 'invalid');
  run(db, 'sarah', 'setAvailability', { date: TODAY, windows: [{ from: '15:00', to: '17:30' }, { from: '08:00', to: '10:00' }] });
  assert.deepEqual(db.availability.u_sarah[TODAY].map((w) => w.from), ['08:00', '15:00']);
  assert.equal(freeAt(db, 'u_sarah', TODAY, '17:00'), 'free');
});

test('comments stay with the task and notify the people involved', () => {
  const db = fresh();
  run(db, 'ahmed', 'addComment', { id: 't_checkin', text: 'I can swing by at 7:15 instead.' });
  assert.equal(db.tasks.find((t) => t.id === 't_checkin').comments.at(-1).text, 'I can swing by at 7:15 instead.');
  assert.ok(viewFor(db, 'u_sarah', NOW).notifications.some((n) => n.kind === 'comment'));
  throwsCode(() => run(db, 'ahmed', 'addComment', { id: 't_checkin', text: '   ' }), 'invalid');
});

test('care spaces: create, invite code join, and double-join is rejected', () => {
  const db = fresh();
  const user = registerUser(db, { name: 'Priya Shah', email: 'priya@example.com' }, NOW);
  assert.deepEqual(viewFor(db, user.id, NOW).dependents, []);
  const { data } = applyCommand(db, user.id, 'createDependent', { name: 'Nana Shah', relation: 'Grandmother', age: 81 }, NOW);
  const dep = db.dependents.find((d) => d.id === data.id);
  const joiner = registerUser(db, { name: 'Raj Shah', email: 'raj@example.com', inviteCode: dep.inviteCode.toLowerCase() }, NOW);
  assert.deepEqual(viewFor(db, joiner.id, NOW).dependents.map((d) => d.id), [dep.id]);
  throwsCode(() => applyCommand(db, joiner.id, 'joinDependent', { code: dep.inviteCode }, NOW), 'conflict');
  throwsCode(() => registerUser(db, { name: 'X Y', email: 'xy@example.com', inviteCode: 'NOPE' }, NOW), 'not_found');
  throwsCode(() => registerUser(db, { name: 'Dup', email: 'PRIYA@example.com' }, NOW), 'conflict');
});

test('notifications can be marked read', () => {
  const db = fresh();
  run(db, 'sarah', 'assignTask', { id: 't_rx', assigneeId: 'u_ahmed' });
  run(db, 'ahmed', 'markNotificationsRead', {});
  assert.ok(viewFor(db, 'u_ahmed', NOW).notifications.every((n) => n.read));
});

test('personal tasks are private, owned by the creator and never notify anyone', () => {
  const db = fresh();
  const { data } = run(db, 'sarah', 'addTask', { title: 'Take a walk', date: TODAY, time: '18:00', personal: true });
  const task = db.tasks.find((t) => t.id === data.id);
  assert.equal(task.dependentId, null);
  assert.equal(task.assigneeId, 'u_sarah');
  assert.equal(db.notifications.filter((n) => n.text.includes('Take a walk')).length, 0);
  assert.equal(db.updates.some((u) => u.title.includes('Take a walk')), false);
  assert.ok(viewFor(db, 'u_sarah').tasks.some((t) => t.id === data.id));
  assert.ok(!viewFor(db, 'u_ahmed').tasks.some((t) => t.id === data.id));
  assert.throws(() => run(db, 'ahmed', 'completeTask', { id: data.id }), (e) => e.status === 404);
  assert.throws(() => run(db, 'sarah', 'assignTask', { id: data.id, assigneeId: 'u_ahmed' }), (e) => e.code === 'invalid');
  const done = run(db, 'sarah', 'completeTask', { id: data.id });
  assert.match(done.data.summary, /^Done:/);
  run(db, 'sarah', 'undoComplete', { id: data.id });
  run(db, 'sarah', 'updateTask', { id: data.id, title: 'Long walk' });
  run(db, 'sarah', 'deleteTask', { id: data.id });
  assert.ok(!db.tasks.some((t) => t.id === data.id));
});

test('reseedKeepingAccounts keeps accounts, their spaces, personal tasks and memberships', async () => {
  const { reseedKeepingAccounts, registerUser: reg } = await import('../shared/engine.js');
  const db = fresh();
  const user = reg(db, { name: 'Zed Newuser', email: 'zed@example.com', inviteCode: 'LILY2026' }, NOW);
  const { data } = applyCommand(db, user.id, 'createDependent', { name: 'Nora Test' }, NOW);
  applyCommand(db, user.id, 'addTask', { title: 'My walk', date: TODAY, time: '18:00', personal: true }, NOW);
  applyCommand(db, user.id, 'addTask', { dependentId: data.id, title: 'Nora meds', date: TODAY, time: '09:00' }, NOW);
  const next = reseedKeepingAccounts(db, '2026-06-17', NOW);
  assert.ok(next.users.some((u) => u.id === user.id));
  assert.ok(next.credentials.some((c) => c.email === 'zed@example.com'));
  assert.ok(next.dependents.some((d) => d.id === data.id));
  assert.ok(next.dependents.find((d) => d.id === 'd_lily').members.some((m) => m.userId === user.id));
  assert.ok(next.tasks.some((t) => t.title === 'My walk') && next.tasks.some((t) => t.title === 'Nora meds'));
  assert.equal(next.clock.date, '2026-06-17');
  assert.equal(next.tasks.filter((t) => t.id === 't_meds').length, 1);
});

test('custom categories: per user, validated, used by tasks, kept after removal', () => {
  const db = fresh();
  run(db, 'sarah', 'addCategory', { name: 'Exercise' });
  throwsCode(() => run(db, 'sarah', 'addCategory', { name: 'exercise' }), 'conflict');
  throwsCode(() => run(db, 'sarah', 'addCategory', { name: 'medication' }), 'conflict');
  throwsCode(() => run(db, 'sarah', 'addCategory', { name: '   ' }), 'invalid');
  assert.deepEqual(viewFor(db, 'u_sarah').me.categories, ['Exercise']);
  assert.deepEqual(viewFor(db, 'u_ahmed').me.categories, []);
  throwsCode(() => run(db, 'ahmed', 'addTask', { dependentId: 'd_robert', title: 'x', date: TODAY, time: '09:00', category: 'Exercise' }), 'invalid');
  const { data } = run(db, 'sarah', 'addTask', { dependentId: 'd_robert', title: 'Stretch', date: TODAY, time: '09:00', category: 'Exercise' });
  const task = db.tasks.find((t) => t.id === data.id);
  assert.equal(task.category, 'Exercise');
  // someone else can edit the task without losing the category; and removing the category keeps tasks intact
  run(db, 'ahmed', 'updateTask', { id: data.id, title: 'Stretch more', category: 'Exercise' });
  run(db, 'sarah', 'removeCategory', { name: 'Exercise' });
  assert.equal(task.category, 'Exercise');
  throwsCode(() => run(db, 'sarah', 'addTask', { dependentId: 'd_robert', title: 'y', date: TODAY, time: '09:00', category: 'Exercise' }), 'invalid');
});

test('tasks can have a start time, a due-by time, or both', () => {
  const db = fresh();
  const mk = (extra) => run(db, 'sarah', 'addTask', { dependentId: 'd_robert', title: 't', date: TODAY, ...extra });
  const task = (extra) => { const id = mk(extra).data.id; return db.tasks.find((t) => t.id === id); };
  const start = task({ time: '16:00', by: false });
  const due = task({ time: '16:00', by: true });
  const both = task({ time: '16:00', by: false, dueTime: '18:00' });
  assert.equal(start.dueTime, null);
  assert.equal(due.dueTime, null);
  assert.equal(both.dueTime, '18:00');
  throwsCode(() => mk({ time: '16:00', by: false, dueTime: '15:00' }), 'invalid');
  throwsCode(() => run(db, 'sarah', 'updateTask', { id: both.id, time: '19:00', by: false, dueTime: '18:00' }), 'invalid');
  // a due-by task ignores any separate due time
  assert.equal(task({ time: '16:00', by: true, dueTime: '18:00' }).dueTime, null);
  // overdue follows the due time when there is one (now is 14:00 in these tests; use a clock-relative check)
  const now = { date: TODAY, minutes: 17 * 60 };
  assert.equal(taskStatus(start, now), 'overdue');
  assert.equal(taskStatus(both, now), 'unassigned'); // started, but not due until 18:00
  assert.equal(taskStatus(both, { date: TODAY, minutes: 18 * 60 + 1 }), 'overdue');
  // availability must cover the whole span
  db.availability.u_ahmed = { [TODAY]: [{ from: '15:00', to: '17:00' }] };
  assert.equal(freeAt(db, 'u_ahmed', TODAY, '16:00'), 'free');
  assert.equal(freeAt(db, 'u_ahmed', TODAY, '16:00', '18:00'), 'busy');
  assert.equal(freeAt(db, 'u_ahmed', TODAY, '15:30', '16:30'), 'free');
});

test('availability follows tasks: owned tasks block time, manual windows are untouched', () => {
  const db = fresh();
  const D = '2026-07-30'; // a day with no seed tasks
  // Ahmed saved 14:00-18:00 today. Give him a 15:00-16:00 task (start-only = about an hour) and a 17:00 due-by task (16:00-17:00).
  db.availability.u_ahmed = { [D]: [{ from: '14:00', to: '18:00' }] };
  const a = run(db, 'sarah', 'addTask', { dependentId: 'd_robert', title: 'Walk', date: D, time: '15:00', by: false, assigneeId: 'u_ahmed' }).data.id;
  assert.deepEqual(taskSpan(db.tasks.find((t) => t.id === a)), { from: '15:00', to: '16:00' });
  const blocks = busyBlocks(db.tasks, 'u_ahmed', D);
  assert.deepEqual(blocks.map((b) => [b.from, b.to, b.title]), [['15:00', '16:00', 'Walk']]);
  assert.deepEqual(windowsMinusBlocks(db.availability.u_ahmed[D], blocks), [{ from: '14:00', to: '15:00' }, { from: '16:00', to: '18:00' }]);
  assert.deepEqual(db.availability.u_ahmed[D], [{ from: '14:00', to: '18:00' }]); // saved windows unchanged
  // a clash is 'busy' even though the saved window covers it; touching edges do not clash
  assert.equal(availabilityFor(db.availability.u_ahmed[D], blocks, '15:30', '16:30').status, 'busy');
  assert.equal(availabilityFor(db.availability.u_ahmed[D], blocks, '16:00', '17:00').status, 'free');
  // ...even with no saved availability
  assert.equal(availabilityFor(undefined, blocks, '15:30', '16:30').status, 'busy');
  assert.equal(availabilityFor(undefined, blocks, '17:00', '18:00').status, 'unknown');
  // reassigning the same task is not blocked by its own time
  assert.equal(freeAt(db, 'u_ahmed', D, '15:00', '16:00', a), 'free');
  assert.equal(freeAt(db, 'u_ahmed', D, '15:00', '16:00'), 'busy');
  // completed tasks free the time again
  run(db, 'ahmed', 'completeTask', { id: a });
  assert.equal(busyBlocks(db.tasks, 'u_ahmed', D).length, 0);
});

test('snapshot shares busy blocks with peers, hiding private task details', () => {
  const db = fresh();
  run(db, 'ahmed', 'addTask', { title: 'Private appt', date: TODAY, time: '10:00', by: false, personal: true });
  const sarahView = viewFor(db, 'u_sarah', NOW);
  const blocks = sarahView.busy.u_ahmed[TODAY];
  const priv = blocks.find((b) => b.from === '10:00');
  assert.ok(priv, 'the time is shared so Sarah can see Ahmed is busy');
  assert.equal(priv.title, null);
  assert.equal(priv.taskId, null);
  assert.ok(!sarahView.tasks.some((t) => t.title === 'Private appt'));
  const own = viewFor(db, 'u_ahmed', NOW).busy.u_ahmed[TODAY].find((b) => b.from === '10:00');
  assert.equal(own.title, 'Private appt');
});
