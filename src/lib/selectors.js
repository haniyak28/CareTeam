import { availabilityFor, taskSpan, taskStatus, windowStatus, windowsMinusBlocks } from '../../shared/engine.js';
import { formatTime, now, relDay, stamp } from './time';

export { availabilityFor, taskSpan, windowStatus, windowsMinusBlocks };

export const userById = (snap, id) => snap.users.find((u) => u.id === id);
export const depById = (snap, id) => snap.dependents.find((d) => d.id === id);

/** People in a care space, with their role there: [{ id, first, name, color, phone, role }]. */
export const circleOf = (snap, dep) =>
  dep.members.map((m) => ({ ...userById(snap, m.userId), role: m.role })).filter((m) => m.id);

export const roleIn = (dep, userId) => dep.members.find((m) => m.userId === userId)?.role ?? '';

export const tasksOf = (snap, depId) => snap.tasks.filter((t) => t.dependentId === depId);
/** Tasks only I can see (no care space). */
export const personalTasks = (snap) => snap.tasks.filter((t) => !t.dependentId);
/** Everything on my plate for one care space: its tasks plus my personal ones. */
export const tasksWithMine = (snap, depId) => [...tasksOf(snap, depId), ...personalTasks(snap)];
export const statusOf = (task) => taskStatus(task, now());

export const STATUS_LABEL = {
  completed: 'Completed',
  overdue: 'Overdue',
  cover: 'Cover needed',
  unassigned: 'Unassigned',
  'in-progress': 'In progress',
  upcoming: 'Upcoming',
};

/** Sort key: date then time. */
export const byDateTime = (a, b) => stamp(a.date, a.time).localeCompare(stamp(b.date, b.time));

/** "by 5:00 PM", "9:00 AM", or "9:00 AM, due by 11:00 AM". */
export const timeLabel = (task) => (task.dueTime ? `${formatTime(task.time)}, due by ${formatTime(task.dueTime)}` : `${task.by ? 'by ' : ''}${formatTime(task.time)}`);
export const dueLabel = (task) => `${relDay(task.date)}, ${timeLabel(task)}`;

/** Tasks that count toward today's progress. */
export function todayScope(tasks) {
  const today = now().date;
  return tasks.filter((t) => t.date === today || (t.date < today && (statusOf(t) === 'overdue' || t.completedOn === today)));
}

export function ownerLine(snap, task) {
  const status = statusOf(task);
  if (task.personal) return status === 'completed' ? 'Done' : 'Just for you';
  if (status === 'completed') return `Done by ${userById(snap, task.completedBy)?.first ?? 'someone'}`;
  if (status === 'cover') return `${userById(snap, task.coverRequest.by)?.first ?? 'Someone'} needs cover`;
  if (!task.assigneeId) return 'No caregiver assigned';
  return `Assigned to ${userById(snap, task.assigneeId)?.first ?? 'someone'}`;
}

export const windowsFor = (snap, userId, date) => snap.availability?.[userId]?.[date];
/** Time already taken by the person's open tasks that day: [{ from, to, taskId, title }]. Titles are null for tasks you can't see. */
export const blocksFor = (snap, userId, date) => snap.busy?.[userId]?.[date] ?? [];
/** Their saved free time minus what their tasks take. null if they have shared nothing. */
export const effectiveWindows = (snap, userId, date) => windowsMinusBlocks(windowsFor(snap, userId, date) ?? null, blocksFor(snap, userId, date));
export const blockLabel = (b) => `${b.title ?? 'Another commitment'} · ${formatTime(b.from)}–${formatTime(b.to)}`;

export function availabilityLabel(windows) {
  if (!windows) return 'Hasn’t shared availability';
  if (!windows.length) return 'Unavailable all day';
  return `Available ${windows.map((w) => `${formatTime(w.from)}–${formatTime(w.to)}`).join(', ')}`;
}
