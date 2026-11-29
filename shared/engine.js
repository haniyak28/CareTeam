// CareTeam domain engine.
//
// All business rules live here as plain functions over a plain-object "db". The Node server
// persists that db in SQLite; the static build runs the very same engine in the browser
// (localStorage), so both modes behave identically.

import { DATE_RE, TIME_RE, addDays, clockNow, formatMinutes, formatTime, minToHHMM, stamp, toMin } from './time.js';

export const CATEGORIES = ['Appointment', 'Medication', 'Transport', 'Groceries', 'Errands', 'Other'];
export const REPEATS = ['Does not repeat', 'Daily', 'Weekly', 'Monthly'];
export const COLORS = ['#17635B', '#1F4E79', '#7A4A00', '#6B2D7B', '#9B1C13', '#14552F'];
export const DEMO_PASSWORD = 'careteam';

export class DomainError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}
const fail = (code, message, status) => { throw new DomainError(code, message, status); };

let seq = 0;
export const newId = (prefix) => {
  const rnd = globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${rnd}${(seq++).toString(36)}`;
};

// ---------------------------------------------------------------- validation helpers
function text(v, name, { min = 0, max = 500, required = false } = {}) {
  if (v === undefined || v === null) v = '';
  if (typeof v !== 'string') fail('invalid', `${name} must be text.`);
  const s = v.trim();
  if ((required || min) && s.length < Math.max(min, 1)) fail('invalid', `${name} is required.`);
  if (s.length > max) fail('invalid', `${name} must be ${max} characters or fewer.`);
  return s;
}
const oneOf = (v, list, name) => (list.includes(v) ? v : fail('invalid', `${name} is not valid.`));
const date = (v, name = 'Date') => (typeof v === 'string' && DATE_RE.test(v) ? v : fail('invalid', `${name} must be a valid date.`));
const time = (v, name = 'Time') => (typeof v === 'string' && TIME_RE.test(v) ? v : fail('invalid', `${name} must be a valid time.`));

// ---------------------------------------------------------------- lookups
const byId = (list, id) => list.find((x) => x.id === id);
const userOf = (db, id) => byId(db.users, id);
const depOf = (db, id) => byId(db.dependents, id);
const memberIds = (dep) => dep.members.map((m) => m.userId);
export const isMember = (dep, userId) => dep.members.some((m) => m.userId === userId);

function requireDep(db, depId, actorId) {
  const dep = depOf(db, depId);
  if (!dep) fail('not_found', 'That care space does not exist.', 404);
  if (!isMember(dep, actorId)) fail('forbidden', 'You are not part of this care circle.', 403);
  return dep;
}
function requireTask(db, taskId, actorId) {
  const task = byId(db.tasks, taskId);
  if (!task) fail('not_found', 'That task no longer exists.', 404);
  // Personal tasks (no dependent) belong to one person and are invisible to everyone else.
  if (!task.dependentId) {
    if (task.createdBy !== actorId) fail('not_found', 'That task no longer exists.', 404);
    return { task, dep: null };
  }
  return { task, dep: requireDep(db, task.dependentId, actorId) };
}
const sharedOnly = (dep, what) => { if (!dep) fail('invalid', `${what} only applies to tasks for a care space.`); };

const nowOf = (db, nowMs) => clockNow(db.clock, nowMs);

// ---------------------------------------------------------------- derived task status
/** completed | overdue | cover | unassigned | in-progress | upcoming */
export function taskStatus(task, now) {
  if (task.state === 'done') return 'completed';
  if (stamp(task.date, task.dueTime ?? task.time) < stamp(now.date, minToHHMM(now.minutes))) return 'overdue';
  if (task.coverRequest) return 'cover';
  if (!task.assigneeId) return 'unassigned';
  return task.state === 'in-progress' ? 'in-progress' : 'upcoming';
}

/** Availability of a caregiver at a time on a date: 'free' | 'busy' | 'unknown'. */
export function windowStatus(windows, hhmm, endHhmm) {
  if (!windows) return 'unknown';
  const start = toMin(hhmm);
  const end = endHhmm ? toMin(endHhmm) : start; // a task with a start and a due time needs the whole span
  return windows.some((w) => start >= toMin(w.from) && end <= toMin(w.to)) ? 'free' : 'busy';
}

// ---- availability that follows the person's tasks
/** A task with only one time is assumed to occupy about this long (before a due-by time, after a start time). */
export const TASK_BLOCK_MIN = 60;
const clampDay = (m) => Math.min(Math.max(m, 0), 24 * 60 - 1);
/** The span of the day a task occupies: start to due when both are given, otherwise ~1 hour next to the single time. */
export function taskSpan(task) {
  const t = toMin(task.time);
  if (task.dueTime) return { from: task.time, to: task.dueTime };
  if (task.by) return { from: minToHHMM(clampDay(t - TASK_BLOCK_MIN)), to: task.time };
  return { from: task.time, to: minToHHMM(clampDay(t + TASK_BLOCK_MIN)) };
}
const overlaps = (a, b) => toMin(a.from) < toMin(b.to) && toMin(b.from) < toMin(a.to);

/** Busy blocks for one person on one date, from the open tasks they own: [{ from, to, taskId, title }]. */
export function busyBlocks(tasks, userId, dateStr, { visible } = {}) {
  return tasks
    .filter((t) => t.assigneeId === userId && t.date === dateStr && t.state !== 'done')
    .map((t) => ({ ...taskSpan(t), taskId: !visible || visible(t) ? t.id : null, title: !visible || visible(t) ? t.title : null }))
    .sort((a, b) => toMin(a.from) - toMin(b.from));
}

/** Their saved free windows with the time their tasks take removed. `null` when they have shared nothing. */
export function windowsMinusBlocks(windows, blocks) {
  if (!windows) return null;
  let out = windows.map((w) => ({ from: w.from, to: w.to }));
  for (const b of blocks) {
    out = out.flatMap((w) => {
      if (!overlaps(w, b)) return [w];
      const parts = [];
      if (toMin(w.from) < toMin(b.from)) parts.push({ from: w.from, to: b.from });
      if (toMin(b.to) < toMin(w.to)) parts.push({ from: b.to, to: w.to });
      return parts;
    });
  }
  return out;
}

/**
 * Can this person take something spanning from..to? Clashing with a task they already own is a definite
 * 'busy' (even if they never shared availability). Otherwise their saved windows decide.
 * Returns { status: 'free' | 'busy' | 'unknown', clash: block | null }.
 */
export function availabilityFor(windows, blocks, from, to, ignoreTaskId = null) {
  const clash = blocks.find((b) => (b.taskId === null || b.taskId !== ignoreTaskId) && overlaps({ from, to }, b)) ?? null;
  if (clash) return { status: 'busy', clash };
  return { status: windowStatus(windows, from, to), clash: null };
}

export const freeAt = (db, userId, dateStr, hhmm, endHhmm, ignoreTaskId = null) =>
  availabilityFor(db.availability?.[userId]?.[dateStr], busyBlocks(db.tasks, userId, dateStr), hhmm, endHhmm ?? hhmm, ignoreTaskId).status;

// ---------------------------------------------------------------- feed + notifications
function pushUpdate(db, now, fields) {
  const update = { id: newId('upd'), date: now.date, at: now.minutes, kind: 'note', title: '', body: '', important: false, taskId: null, ...fields };
  db.updates.unshift(update);
  return update;
}
function notify(db, now, actorId, userIds, fields) {
  for (const userId of new Set(userIds)) {
    if (userId && userId !== actorId) {
      db.notifications.unshift({ id: newId('ntf'), userId, byId: actorId, date: now.date, at: now.minutes, read: false, taskId: null, ...fields });
    }
  }
  // keep the inbox bounded
  if (db.notifications.length > 400) db.notifications.length = 400;
}
const first = (db, id) => userOf(db, id)?.first ?? 'Someone';

// ---------------------------------------------------------------- seed data
const SEED_USER_IDS = ['u_sarah', 'u_ahmed', 'u_emily'];
const SEED_DEPENDENT_IDS = ['d_robert', 'd_lily'];

/**
 * Fresh demo data dated to today that KEEPS everything people created themselves: accounts, their
 * care spaces (with tasks and updates), personal tasks, availability and circle memberships.
 * Used when the demo day rolls over and by "Reset demo data", so nobody loses their account.
 */
export function reseedKeepingAccounts(old, todayDate, nowMs = Date.now()) {
  const fresh = seedDb(todayDate, nowMs);
  if (!old) return fresh;
  const mine = new Set(old.users.filter((u) => !SEED_USER_IDS.includes(u.id)).map((u) => u.id));
  const ownDeps = old.dependents.filter((d) => !SEED_DEPENDENT_IDS.includes(d.id));
  const ownDepIds = new Set(ownDeps.map((d) => d.id));
  for (const u of fresh.users) { const prev = old.users.find((x) => x.id === u.id); if (prev?.customCategories) u.customCategories = prev.customCategories; }
  fresh.users.push(...old.users.filter((u) => mine.has(u.id)));
  fresh.credentials.push(...old.credentials.filter((c) => mine.has(c.userId)));
  fresh.dependents.push(...ownDeps);
  for (const dep of fresh.dependents.filter((d) => SEED_DEPENDENT_IDS.includes(d.id))) {
    const before = old.dependents.find((d) => d.id === dep.id);
    for (const m of before?.members ?? []) if (mine.has(m.userId) && !dep.members.some((x) => x.userId === m.userId)) dep.members.push(m);
  }
  fresh.tasks.push(...old.tasks.filter((t) => ownDepIds.has(t.dependentId) || (!t.dependentId && mine.has(t.createdBy))));
  fresh.updates.push(...old.updates.filter((u) => ownDepIds.has(u.dependentId)));
  fresh.notifications.unshift(...old.notifications.filter((n) => mine.has(n.userId)));
  for (const id of mine) if (old.availability?.[id]) fresh.availability[id] = old.availability[id];
  return fresh;
}

export function seedDb(todayDate, nowMs = Date.now(), startMinutes = 9 * 60 + 41) {
  const d = (n) => addDays(todayDate, n);
  const mk = (o) => ({
    description: '', instructions: '', repeat: 'Does not repeat', by: false, state: 'todo', coverRequest: null,
    comments: [], completedBy: null, completedOn: null, completedAt: null, handoffNote: '', completionUpdateId: null,
    createdBy: 'u_sarah', createdAt: 0, ...o,
  });
  const users = [
    { id: 'u_sarah', name: 'Sarah Williams', first: 'Sarah', color: COLORS[0], phone: '(555) 010-3381' },
    { id: 'u_ahmed', name: 'Ahmed Williams', first: 'Ahmed', color: COLORS[1], phone: '(555) 010-4417' },
    { id: 'u_emily', name: 'Emily Chen', first: 'Emily', color: COLORS[2], phone: '(555) 010-5530' },
  ];
  const credentials = users.map((u) => ({ userId: u.id, email: `${u.first.toLowerCase()}@careteam.app` }));
  const dependents = [
    {
      id: 'd_robert', name: 'Robert Williams', first: 'Robert', relation: 'Father', age: 74, color: COLORS[1], inviteCode: 'ROBERT26',
      members: [{ userId: 'u_sarah', role: 'Daughter · Coordinator' }, { userId: 'u_ahmed', role: 'Son' }, { userId: 'u_emily', role: 'Professional caregiver' }],
      contacts: [{ name: 'Sarah', role: 'Primary contact', phone: '(555) 010-3381' }, { name: 'Dr. Patel', role: 'Family doctor', phone: '(555) 010-1048' }],
      medications: ['Lisinopril · 10 mg, each morning', 'Vitamin D · 1,000 IU, with breakfast'],
      nextAppointment: `Physiotherapy · ${d(1)} 10:00 AM · Oakwood Clinic`,
      instructions: 'Prefers a call before visitors arrive. Use the side entrance. Encourage short walks and keep water within reach.',
    },
    {
      id: 'd_lily', name: 'Lily Williams', first: 'Lily', relation: 'Daughter', age: 8, color: COLORS[3], inviteCode: 'LILY2026',
      members: [{ userId: 'u_sarah', role: 'Parent · Coordinator' }, { userId: 'u_ahmed', role: 'Uncle' }],
      contacts: [{ name: 'Sarah', role: 'Parent', phone: '(555) 010-3381' }, { name: 'Maple Grove School', role: 'Front office', phone: '(555) 010-7720' }],
      medications: ['Allergy tablet · 5 mg, as needed'],
      nextAppointment: `Dental checkup · ${d(3)} 3:00 PM · Maple Dental`,
      instructions: 'Pick up from the side gate at 3:15 PM. Afternoon snack is in her lunch bag. Call Sarah if plans change.',
    },
  ];
  const tasks = [
    mk({ id: 't_meds', dependentId: 'd_robert', title: 'Morning medication', category: 'Medication', date: todayDate, time: '08:00', assigneeId: 'u_emily', state: 'done', repeat: 'Daily', description: 'Give Robert his morning tablets with breakfast.', completedBy: 'u_emily', completedOn: todayDate, completedAt: toMin('08:20'), handoffNote: 'Gave both tablets with breakfast. He ate most of his toast.' }),
    mk({ id: 't_walk', dependentId: 'd_robert', title: 'Morning walk', category: 'Other', date: todayDate, time: '09:00', assigneeId: 'u_sarah', state: 'done', description: 'A short walk around the block to keep him moving.', completedBy: 'u_sarah', completedOn: todayDate, completedAt: toMin('09:30'), handoffNote: '20 minutes around the block. He was in good spirits.' }),
    mk({ id: 't_meals', dependentId: 'd_robert', title: 'Prepare weekly meals', category: 'Other', date: todayDate, time: '12:30', assigneeId: 'u_emily', state: 'in-progress', description: "Cook and portion Robert's lunches and dinners for the week.", instructions: 'Low-salt recipes only. Label each container with the day.', comments: [{ id: 'c_1', by: 'u_sarah', date: addDays(todayDate, -2), at: toMin('18:10'), text: 'He enjoyed the chicken soup last week. Make that again if you can.' }] }),
    mk({ id: 't_rx', dependentId: 'd_robert', title: 'Prescription pickup', category: 'Medication', date: todayDate, time: '17:00', by: true, assigneeId: null, description: "Collect Robert's monthly prescription refills from Greenway Pharmacy.", instructions: "Greenway Pharmacy · 24 Oak Street\nAsk for lisinopril and vitamin D refills.\nBring Robert's prescription card.\nPharmacy closes at 6:00 PM.", comments: [{ id: 'c_2', by: 'u_sarah', date: todayDate, at: toMin('08:45'), text: "Please leave the refills in Dad's kitchen cabinet and add a note once collected." }] }),
    mk({ id: 't_checkin', dependentId: 'd_robert', title: 'Evening check-in', category: 'Other', date: todayDate, time: '19:00', assigneeId: 'u_sarah', description: 'Visit or call to make sure Robert has what he needs for the night.', instructions: 'Check the front door is locked and the stove is off.' }),
    mk({ id: 't_physio', dependentId: 'd_robert', title: 'Physiotherapy visit', category: 'Appointment', date: d(1), time: '10:00', assigneeId: 'u_sarah', description: "Robert's weekly physiotherapy session at Oakwood Clinic.", instructions: 'Oakwood Clinic · 80 Maple Avenue\nWear loose clothing.\nBring the exercise sheet from last visit.', comments: [{ id: 'c_3', by: 'u_ahmed', date: todayDate, at: toMin('09:12'), text: 'Park in the rear lot. The front is closed for repairs.' }] }),
    mk({ id: 't_dental', dependentId: 'd_robert', title: 'Book dental checkup', category: 'Appointment', date: d(-1), time: '16:00', assigneeId: 'u_sarah', description: "Arrange Robert's routine dental checkup and share the confirmed appointment.", instructions: "Call Oak Dental · (555) 010-4412\nBook Robert's routine dental checkup.\nRequest a late-morning appointment.\nShare the confirmed date with the team.", comments: [{ id: 'c_4', by: 'u_emily', date: d(-1), at: toMin('10:00'), text: "Robert prefers a late-morning appointment. Please check Sarah's availability first." }] }),
    mk({ id: 't_groc', dependentId: 'd_robert', title: 'Weekly groceries', category: 'Groceries', date: d(2), time: '16:30', assigneeId: 'u_ahmed', description: 'Pick up the weekly grocery order.', instructions: 'List is on the fridge. Low-salt options where possible.' }),
    mk({ id: 't_school', dependentId: 'd_lily', title: 'School pickup', category: 'Transport', date: todayDate, time: '15:15', by: true, assigneeId: 'u_ahmed', description: 'Pick Lily up from the side gate at Maple Grove School.' }),
    mk({ id: 't_swim', dependentId: 'd_lily', title: 'Swimming lesson', category: 'Appointment', date: d(2), time: '16:30', assigneeId: null, description: 'Drop Lily at Lakeside Pool and stay for the lesson.' }),
  ];
  const updates = [
    { id: 'upd_1', dependentId: 'd_robert', authorId: 'u_emily', date: todayDate, at: toMin('08:20'), kind: 'completed', title: 'Completed: Morning medication', body: 'Gave both tablets with breakfast. He ate most of his toast.', important: false, taskId: 't_meds' },
    { id: 'upd_2', dependentId: 'd_robert', authorId: 'u_ahmed', date: todayDate, at: toMin('09:12'), kind: 'note', title: 'Shared an update', body: 'Physiotherapy tomorrow: park in the rear lot, the front is closed for repairs.', important: true, taskId: null },
    { id: 'upd_3', dependentId: 'd_robert', authorId: 'u_sarah', date: todayDate, at: toMin('09:30'), kind: 'completed', title: 'Completed: Morning walk', body: '20 minutes around the block. He was in good spirits.', important: false, taskId: 't_walk' },
  ];
  updates.sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  const win = (...pairs) => pairs.map(([from, to]) => ({ from, to }));
  const availability = {
    u_sarah: { [todayDate]: win(['18:00', '21:00']), [d(1)]: win(['07:00', '09:00'], ['17:00', '21:00']) },
    u_ahmed: { [todayDate]: win(['14:00', '18:00']), [d(1)]: win(['09:00', '17:00']), [d(2)]: win(['12:00', '20:00']) },
    u_emily: { [todayDate]: win(['09:00', '13:00']), [d(1)]: win(['08:00', '16:00']) },
  };
  return {
    clock: { date: todayDate, minutes: startMinutes, anchorMs: nowMs },
    users, credentials, dependents, tasks, updates, availability,
    notifications: [],
  };
}

// ---------------------------------------------------------------- per-user view
const publicUser = (u) => ({ id: u.id, name: u.name, first: u.first, color: u.color, phone: u.phone });

/** Everything one signed-in user is allowed to see. */
export function viewFor(db, userId, nowMs = Date.now()) {
  const me = userOf(db, userId);
  if (!me) fail('unauthorized', 'Please sign in again.', 401);
  const deps = db.dependents.filter((d) => isMember(d, userId));
  const depIds = new Set(deps.map((d) => d.id));
  const peers = new Set(deps.flatMap(memberIds));
  const cred = db.credentials.find((c) => c.userId === userId);
  const availability = {};
  for (const id of peers) if (db.availability[id]) availability[id] = db.availability[id];
  return {
    clock: { ...clockNow(db.clock, nowMs), serverMs: nowMs },
    me: { ...publicUser(me), email: cred?.email ?? '', categories: me.customCategories ?? [] },
    users: db.users.filter((u) => peers.has(u.id)).map(publicUser),
    dependents: deps.map((d) => ({ ...d, inviteCode: d.inviteCode })),
    tasks: db.tasks.filter((t) => (t.dependentId ? depIds.has(t.dependentId) : t.createdBy === userId)),
    updates: db.updates.filter((u) => depIds.has(u.dependentId)).slice(0, 200),
    notifications: db.notifications.filter((n) => n.userId === userId).slice(0, 60),
    availability,
    // Each peer's task-driven busy time per date. Titles are only included for tasks this person may see.
    busy: busyFor(db, [...peers], (t) => (t.dependentId ? depIds.has(t.dependentId) : t.createdBy === userId)),
  };
}

function busyFor(db, userIds, canSee) {
  const out = {};
  for (const id of userIds) {
    const dates = [...new Set(db.tasks.filter((t) => t.assigneeId === id && t.state !== 'done').map((t) => t.date))];
    for (const d of dates) (out[id] ??= {})[d] = busyBlocks(db.tasks, id, d, { visible: canSee });
  }
  return out;
}

// ---------------------------------------------------------------- commands
// Each command mutates `db`, returns { data?, touched: [collections] } and may throw DomainError.
const MAX_CUSTOM_CATEGORIES = 20;
/** A task category is a built-in one, one of the actor's own, or (when editing) the category the task already has. */
const categoryFor = (db, actorId, value, existing) => {
  const name = text(value ?? 'Other', 'Category', { required: true, max: 30 });
  const own = userOf(db, actorId)?.customCategories ?? [];
  if (CATEGORIES.includes(name) || own.includes(name) || existing?.category === name) return name;
  return fail('invalid', 'Category is not valid. Add it to your categories first.');
};

const taskFields = (db, dep, p, existing, actorId) => {
  const out = {};
  if (!existing || 'title' in p) out.title = text(p.title, 'Title', { required: true, max: 120 });
  if (!existing || 'description' in p) out.description = text(p.description, 'Description', { max: 600 });
  if (!existing || 'instructions' in p) out.instructions = text(p.instructions, 'Instructions', { max: 1200 });
  if (!existing || 'category' in p) out.category = categoryFor(db, actorId, p.category, existing);
  if (!existing || 'repeat' in p) out.repeat = oneOf(p.repeat ?? 'Does not repeat', REPEATS, 'Repeat');
  if (!existing || 'date' in p) out.date = date(p.date);
  if (!existing || 'time' in p) out.time = time(p.time);
  if (!existing || 'by' in p) out.by = Boolean(p.by);
  // A task has a start time, a due-by time, or both. `time` is the start (or the single due-by time when `by` is set);
  // `dueTime` is only used when both are given.
  if (!existing || 'dueTime' in p) out.dueTime = p.dueTime ? time(p.dueTime, 'Due time') : null;
  const merged = { ...(existing ?? {}), ...out };
  if (merged.by) out.dueTime = null;
  const due = 'dueTime' in out ? out.dueTime : existing?.dueTime;
  if (due && toMin(due) <= toMin(merged.time)) fail('invalid', 'The due time must be after the start time.');
  if ('assigneeId' in p && p.assigneeId) {
    if (!isMember(dep, p.assigneeId)) fail('invalid', 'You can only assign people in this care circle.');
    out.assigneeId = p.assigneeId;
  } else if (!existing) out.assigneeId = null;
  return out;
};

const COMMANDS = {
  updateMe(db, a, p) {
    const u = userOf(db, a);
    if ('name' in p) {
      u.name = text(p.name, 'Name', { required: true, max: 80 });
      u.first = u.name.split(/\s+/)[0];
    }
    if ('phone' in p) u.phone = text(p.phone, 'Phone', { max: 30 });
    return { touched: ['users'] };
  },

  addCategory(db, a, p) {
    const u = userOf(db, a);
    const name = text(p.name, 'Category name', { required: true, max: 30 });
    const list = u.customCategories ?? [];
    const taken = [...CATEGORIES, ...list].some((c) => c.toLowerCase() === name.toLowerCase());
    if (taken) fail('conflict', `You already have a category called “${name}”.`, 409);
    if (list.length >= MAX_CUSTOM_CATEGORIES) fail('invalid', `You can have up to ${MAX_CUSTOM_CATEGORIES} of your own categories.`);
    u.customCategories = [...list, name];
    return { data: { name }, touched: ['users'] };
  },

  removeCategory(db, a, p) {
    const u = userOf(db, a);
    u.customCategories = (u.customCategories ?? []).filter((c) => c !== p.name);
    return { touched: ['users'] };
  },

  createDependent(db, a, p, now) {
    const name = text(p.name, 'Name', { required: true, max: 80 });
    const age = p.age === '' || p.age == null ? null : Number(p.age);
    if (age !== null && (!Number.isInteger(age) || age < 0 || age > 120)) fail('invalid', 'Age must be a whole number between 0 and 120.');
    const dep = {
      id: newId('d'), name, first: name.split(/\s+/)[0], relation: text(p.relation, 'Relationship', { max: 40 }) || 'Dependent', age,
      color: COLORS[db.dependents.length % COLORS.length], inviteCode: newId('x').slice(2, 8).toUpperCase() + String(Math.floor(Math.random() * 90 + 10)),
      members: [{ userId: a, role: text(p.myRole, 'Your role', { max: 40 }) || 'Coordinator' }],
      contacts: [], medications: [], nextAppointment: '', instructions: '',
    };
    db.dependents.push(dep);
    return { data: { id: dep.id }, touched: ['dependents'] };
  },

  joinDependent(db, a, p, now) {
    const code = text(p.code, 'Invite code', { required: true, max: 20 }).toUpperCase();
    const dep = db.dependents.find((d) => d.inviteCode === code);
    if (!dep) fail('not_found', 'That invite code was not found. Check it and try again.', 404);
    if (isMember(dep, a)) fail('conflict', `You are already in ${dep.first}'s care circle.`, 409);
    dep.members.push({ userId: a, role: text(p.role, 'Your role', { max: 40 }) || 'Caregiver' });
    pushUpdate(db, now, { dependentId: dep.id, authorId: a, kind: 'joined', title: `${first(db, a)} joined the care circle` });
    notify(db, now, a, memberIds(dep), { kind: 'joined', dependentId: dep.id, text: `${first(db, a)} joined ${dep.first}'s care circle.` });
    return { data: { id: dep.id }, touched: ['dependents', 'updates', 'notifications'] };
  },

  updateDependent(db, a, p, now) {
    const dep = requireDep(db, p.id, a);
    if ('name' in p) { dep.name = text(p.name, 'Name', { required: true, max: 80 }); dep.first = dep.name.split(/\s+/)[0]; }
    if ('relation' in p) dep.relation = text(p.relation, 'Relationship', { max: 40 });
    if ('age' in p) {
      const age = p.age === '' || p.age == null ? null : Number(p.age);
      if (age !== null && (!Number.isInteger(age) || age < 0 || age > 120)) fail('invalid', 'Age must be a whole number between 0 and 120.');
      dep.age = age;
    }
    if ('nextAppointment' in p) dep.nextAppointment = text(p.nextAppointment, 'Next appointment', { max: 200 });
    if ('instructions' in p) dep.instructions = text(p.instructions, 'Care instructions', { max: 1200 });
    if ('medications' in p) {
      if (!Array.isArray(p.medications) || p.medications.length > 30) fail('invalid', 'Medications are not valid.');
      dep.medications = p.medications.map((m) => text(m, 'Medication', { max: 120 })).filter(Boolean);
    }
    if ('contacts' in p) {
      if (!Array.isArray(p.contacts) || p.contacts.length > 20) fail('invalid', 'Contacts are not valid.');
      dep.contacts = p.contacts
        .map((c) => ({ name: text(c.name, 'Contact name', { max: 80 }), role: text(c.role, 'Contact role', { max: 60 }), phone: text(c.phone, 'Contact phone', { max: 30 }) }))
        .filter((c) => c.name);
    }
    pushUpdate(db, now, { dependentId: dep.id, authorId: a, kind: 'profile', title: `Updated ${dep.first}'s profile` });
    return { touched: ['dependents', 'updates'] };
  },

  addTask(db, a, p, now) {
    if (!p.dependentId || p.personal) {
      // A task just for me: no care space, no notifications, owned by the creator.
      const f = taskFields(db, null, { ...p, assigneeId: null }, null, a);
      const task = {
        id: newId('t'), dependentId: null, personal: true, state: 'todo', coverRequest: null, comments: [], completedBy: null, completedOn: null,
        completedAt: null, handoffNote: '', completionUpdateId: null, createdBy: a, createdAt: now.minutes, ...f, assigneeId: a,
      };
      db.tasks.push(task);
      return { data: { id: task.id }, touched: ['tasks'] };
    }
    const dep = requireDep(db, p.dependentId, a);
    const f = taskFields(db, dep, p, null, a);
    const task = {
      id: newId('t'), dependentId: dep.id, state: 'todo', coverRequest: null, comments: [], completedBy: null, completedOn: null,
      completedAt: null, handoffNote: '', completionUpdateId: null, createdBy: a, createdAt: now.minutes, ...f,
    };
    db.tasks.push(task);
    const assignee = task.assigneeId ? first(db, task.assigneeId) : null;
    pushUpdate(db, now, { dependentId: dep.id, authorId: a, kind: 'added', taskId: task.id, title: `Added a task: ${task.title}`, body: assignee ? `Assigned to ${assignee}.` : 'Nobody is assigned yet.' });
    if (task.assigneeId) notify(db, now, a, [task.assigneeId], { kind: 'assigned', taskId: task.id, dependentId: dep.id, text: `${first(db, a)} assigned you “${task.title}”.` });
    else notify(db, now, a, memberIds(dep), { kind: 'unassigned', taskId: task.id, dependentId: dep.id, text: `New task needs an owner: “${task.title}”.` });
    return { data: { id: task.id }, touched: ['tasks', 'updates', 'notifications'] };
  },

  updateTask(db, a, p, now) {
    const { task, dep } = requireTask(db, p.id, a);
    if (task.state === 'done' && Object.keys(p).some((k) => k !== 'id' && k !== 'comments')) fail('conflict', 'Reopen this task before editing it.', 409);
    const patch = taskFields(db, dep, dep ? p : { ...p, assigneeId: null }, task, a);
    if ('state' in p) patch.state = oneOf(p.state, ['todo', 'in-progress'], 'Status');
    Object.assign(task, patch);
    if (!dep) return { touched: ['tasks'] };
    if (Object.keys(p).some((k) => ['title', 'date', 'time', 'category', 'description', 'instructions', 'repeat', 'by'].includes(k))) {
      pushUpdate(db, now, { dependentId: dep.id, authorId: a, kind: 'edited', taskId: task.id, title: `Edited task: ${task.title}` });
      if (task.assigneeId) notify(db, now, a, [task.assigneeId], { kind: 'edited', taskId: task.id, dependentId: dep.id, text: `${first(db, a)} changed “${task.title}”.` });
    }
    return { touched: ['tasks', 'updates', 'notifications'] };
  },

  deleteTask(db, a, p, now) {
    const { task, dep } = requireTask(db, p.id, a);
    db.tasks = db.tasks.filter((t) => t.id !== task.id);
    if (!dep) return { touched: ['tasks'] };
    pushUpdate(db, now, { dependentId: dep.id, authorId: a, kind: 'removed', title: `Removed task: ${task.title}` });
    if (task.assigneeId) notify(db, now, a, [task.assigneeId], { kind: 'removed', dependentId: dep.id, text: `${first(db, a)} removed “${task.title}”.` });
    return { touched: ['tasks', 'updates', 'notifications'] };
  },

  assignTask(db, a, p, now) {
    const { task, dep } = requireTask(db, p.id, a);
    sharedOnly(dep, 'Assigning');
    if (task.state === 'done') fail('conflict', 'This task is already completed.', 409);
    const to = p.assigneeId ?? null;
    if (to && !isMember(dep, to)) fail('invalid', 'You can only assign people in this care circle.');
    const prev = task.assigneeId;
    const requester = task.coverRequest?.by;
    task.assigneeId = to;
    task.coverRequest = null;
    if (to) {
      const span = taskSpan(task);
      const status = freeAt(db, to, task.date, span.from, span.to, task.id);
      const when = `${formatTime(span.from)} to ${formatTime(span.to)}`;
      const body = status === 'free' ? `${first(db, to)} is free ${when}.` : status === 'busy' ? `${first(db, to)} is not free ${when}.` : '';
      pushUpdate(db, now, { dependentId: dep.id, authorId: a, kind: 'assigned', taskId: task.id, title: `${prev ? 'Reassigned' : 'Assigned'} ${task.title.toLowerCase()} to ${first(db, to)}`, body });
      notify(db, now, a, [to], { kind: 'assigned', taskId: task.id, dependentId: dep.id, text: `${first(db, a)} assigned you “${task.title}”.` });
    } else {
      pushUpdate(db, now, { dependentId: dep.id, authorId: a, kind: 'unassigned', taskId: task.id, title: `Unassigned ${task.title.toLowerCase()}` });
    }
    if (requester && to) notify(db, now, a, [requester], { kind: 'cover', taskId: task.id, dependentId: dep.id, text: `${first(db, to)} will cover “${task.title}”.` });
    if (prev && prev !== to && prev !== requester) notify(db, now, a, [prev], { kind: 'reassigned', taskId: task.id, dependentId: dep.id, text: `“${task.title}” was reassigned${to ? ` to ${first(db, to)}` : ''}.` });
    return { touched: ['tasks', 'updates', 'notifications'] };
  },

  claimTask(db, a, p, now) {
    const { task, dep } = requireTask(db, p.id, a);
    sharedOnly(dep, 'Taking a task');
    if (task.state === 'done') fail('conflict', 'This task is already completed.', 409);
    if (task.assigneeId === a && !task.coverRequest) fail('conflict', 'You are already responsible for this task.', 409);
    if (task.assigneeId && !task.coverRequest && task.assigneeId !== a) fail('conflict', `${first(db, task.assigneeId)} already owns this task. Ask to reassign it instead.`, 409);
    return COMMANDS.assignTask(db, a, { id: p.id, assigneeId: a }, now);
  },

  requestCover(db, a, p, now) {
    const { task, dep } = requireTask(db, p.id, a);
    sharedOnly(dep, 'Asking for cover');
    if (task.assigneeId !== a) fail('forbidden', 'Only the person responsible can ask for cover.', 403);
    if (task.state === 'done') fail('conflict', 'This task is already completed.', 409);
    if (task.coverRequest) fail('conflict', 'Cover has already been requested.', 409);
    const reason = text(p.reason, 'Reason', { max: 200 });
    task.coverRequest = { by: a, date: now.date, at: now.minutes, reason };
    pushUpdate(db, now, { dependentId: dep.id, authorId: a, kind: 'cover', taskId: task.id, important: true, title: `Needs cover: ${task.title}`, body: reason || `${first(db, a)} can't make it.` });
    notify(db, now, a, memberIds(dep), { kind: 'cover', taskId: task.id, dependentId: dep.id, text: `${first(db, a)} can't do “${task.title}”. Can you cover it?` });
    return { touched: ['tasks', 'updates', 'notifications'] };
  },

  cancelCover(db, a, p) {
    const { task } = requireTask(db, p.id, a);
    if (task.coverRequest?.by !== a) fail('forbidden', 'Only the person who asked for cover can cancel it.', 403);
    task.coverRequest = null;
    return { touched: ['tasks'] };
  },

  completeTask(db, a, p, now) {
    const { task, dep } = requireTask(db, p.id, a);
    if (task.state === 'done') fail('conflict', 'This task was already completed.', 409);
    const note = text(p.note, 'Note', { max: 800 });
    const share = p.share !== false;
    task.state = 'done';
    task.coverRequest = null;
    task.assigneeId = task.assigneeId ?? a;
    task.completedBy = a;
    task.completedOn = now.date;
    task.completedAt = now.minutes;
    task.handoffNote = note;
    if (!dep) return { data: { summary: `Done: ${formatMinutes(now.minutes)}. Nice work!` }, touched: ['tasks'] };
    const upd = pushUpdate(db, now, { dependentId: dep.id, authorId: a, kind: 'completed', taskId: task.id, title: `Completed: ${task.title}`, body: share ? note : '' });
    task.completionUpdateId = upd.id;
    notify(db, now, a, [task.createdBy, task.assigneeId], { kind: 'completed', taskId: task.id, dependentId: dep.id, text: `${first(db, a)} completed “${task.title}” at ${formatMinutes(now.minutes)}.` });
    return { data: { summary: `Done: ${first(db, a)}, ${formatMinutes(now.minutes)}` }, touched: ['tasks', 'updates', 'notifications'] };
  },

  undoComplete(db, a, p) {
    const { task } = requireTask(db, p.id, a);
    if (task.state !== 'done') fail('conflict', 'This task is not completed.', 409);
    if (task.completedBy !== a) fail('forbidden', 'Only the person who completed it can undo this.', 403);
    db.updates = db.updates.filter((u) => u.id !== task.completionUpdateId);
    Object.assign(task, { state: 'todo', completedBy: null, completedOn: null, completedAt: null, handoffNote: '', completionUpdateId: null });
    return { touched: ['tasks', 'updates'] };
  },

  addComment(db, a, p, now) {
    const { task, dep } = requireTask(db, p.id, a);
    sharedOnly(dep, 'Comments');
    const body = text(p.text, 'Comment', { required: true, max: 500 });
    task.comments.push({ id: newId('c'), by: a, date: now.date, at: now.minutes, text: body });
    pushUpdate(db, now, { dependentId: dep.id, authorId: a, kind: 'comment', taskId: task.id, title: `Commented on ${task.title}`, body });
    const others = [task.assigneeId, task.createdBy, ...task.comments.map((c) => c.by)];
    notify(db, now, a, others, { kind: 'comment', taskId: task.id, dependentId: dep.id, text: `${first(db, a)} commented on “${task.title}”.` });
    return { touched: ['tasks', 'updates', 'notifications'] };
  },

  postUpdate(db, a, p, now) {
    const dep = requireDep(db, p.dependentId, a);
    const body = text(p.text, 'Update', { required: true, max: 800 });
    const important = Boolean(p.important);
    pushUpdate(db, now, { dependentId: dep.id, authorId: a, kind: 'note', title: 'Shared an update', body, important });
    if (important) notify(db, now, a, memberIds(dep), { kind: 'important', dependentId: dep.id, text: `Important from ${first(db, a)}: ${body.slice(0, 90)}` });
    return { touched: ['updates', 'notifications'] };
  },

  setAvailability(db, a, p) {
    const day = date(p.date);
    if (!Array.isArray(p.windows) || p.windows.length > 4) fail('invalid', 'Add up to four time windows.');
    const windows = p.windows.map((w) => ({ from: time(w.from, 'Start time'), to: time(w.to, 'End time') })).sort((x, y) => toMin(x.from) - toMin(y.from));
    windows.forEach((w, i) => {
      if (toMin(w.to) <= toMin(w.from)) fail('invalid', 'Each end time must be after its start time.');
      if (i && toMin(w.from) < toMin(windows[i - 1].to)) fail('invalid', 'Time windows cannot overlap.');
    });
    db.availability[a] = { ...(db.availability[a] ?? {}), [day]: windows };
    return { touched: ['availability'] };
  },

  markNotificationsRead(db, a, p) {
    const ids = Array.isArray(p.ids) ? new Set(p.ids) : null;
    db.notifications.forEach((n) => { if (n.userId === a && (!ids || ids.has(n.id))) n.read = true; });
    return { touched: ['notifications'] };
  },
};

export const COMMAND_NAMES = Object.keys(COMMANDS);

/** Apply one command on behalf of `actorId`. Returns { data, touched }. */
export function applyCommand(db, actorId, type, payload = {}, nowMs = Date.now()) {
  const fn = COMMANDS[type];
  if (!fn) fail('not_found', 'Unknown action.', 404);
  if (!userOf(db, actorId)) fail('unauthorized', 'Please sign in again.', 401);
  const result = fn(db, actorId, payload ?? {}, nowOf(db, nowMs));
  return { data: result.data ?? null, touched: result.touched ?? [] };
}

/** Create a user record (credentials are handled by the caller). */
export function addUser(db, { name, email }, nowMs = Date.now()) {
  const clean = text(name, 'Name', { required: true, max: 80 });
  const mail = text(email, 'Email', { required: true, max: 120 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) fail('invalid', 'Enter an email like you@example.com.');
  if (db.credentials.some((c) => c.email === mail)) fail('conflict', 'An account with that email already exists. Try signing in.', 409);
  const user = { id: newId('u'), name: clean, first: clean.split(/\s+/)[0], color: COLORS[db.users.length % COLORS.length], phone: '' };
  db.users.push(user);
  db.credentials.push({ userId: user.id, email: mail });
  const now = nowOf(db, nowMs);
  db.availability[user.id] = { [now.date]: [{ from: '09:00', to: '21:00' }] };
  return user;
}

export const findUserByEmail = (db, email) => {
  const cred = db.credentials.find((c) => c.email === String(email ?? '').trim().toLowerCase());
  return cred ? userOf(db, cred.userId) : null;
};

/** Create an account and (optionally) join a care circle with an invite code, all or nothing. */
export function registerUser(db, { name, email, inviteCode }, nowMs = Date.now()) {
  const code = inviteCode ? String(inviteCode).trim().toUpperCase() : '';
  if (code && !db.dependents.some((d) => d.inviteCode === code)) fail('not_found', 'That invite code was not found. Check it and try again.', 404);
  const user = addUser(db, { name, email }, nowMs);
  if (code) applyCommand(db, user.id, 'joinDependent', { code, role: 'Caregiver' }, nowMs);
  return user;
}
