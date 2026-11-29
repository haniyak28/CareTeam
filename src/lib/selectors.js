import { TODAY, formatTime, relDay, toMin } from './time';

export const caregiverById = (state, id) => state.caregivers.find((c) => c.id === id);
export const dependentById = (state, id) => state.dependents.find((d) => d.id === id);
export const currentUser = (state) => caregiverById(state, state.userId);
export const currentDependent = (state) => dependentById(state, state.dependentId);

export const tasksForDependent = (state, depId = state.dependentId) =>
  state.tasks.filter((t) => t.dependentId === depId);

/** completed | overdue | unassigned | in-progress | upcoming */
export function displayStatus(task) {
  if (task.status === 'completed') return 'completed';
  if (task.status === 'overdue') return 'overdue';
  if (!task.assigneeId) return 'unassigned';
  return task.status === 'in-progress' ? 'in-progress' : 'upcoming';
}

export const STATUS_LABEL = {
  completed: 'Completed',
  overdue: 'Overdue',
  unassigned: 'Unassigned',
  'in-progress': 'In progress',
  upcoming: 'Upcoming',
};

export const byDateTime = (a, b) =>
  a.date === b.date ? toMin(a.time) - toMin(b.time) : a.date.localeCompare(b.date);

export function dueLabel(task) {
  return `${relDay(task.date)}, ${task.by ? 'by ' : ''}${formatTime(task.time)}`;
}

/** Tasks that count toward today's progress: due today, or overdue/finished-today catch-ups. */
export function todayScope(tasks) {
  return tasks.filter(
    (t) => t.date === TODAY || (t.date < TODAY && (t.status === 'overdue' || t.completedOn === TODAY)),
  );
}

export function ownerLine(state, task) {
  const status = displayStatus(task);
  if (status === 'unassigned') return 'No caregiver assigned';
  const owner = caregiverById(state, task.assigneeId);
  if (status === 'completed') {
    const by = caregiverById(state, task.completedBy || task.assigneeId);
    return `${by?.first ?? 'Someone'} · Completed`;
  }
  return `${owner?.first ?? 'Someone'} · Assigned`;
}

/** Is this caregiver free at the given time? Availability data is for the demo day only. */
export function isFree(avail, hhmm) {
  if (!avail) return false;
  const t = toMin(hhmm);
  if (avail.status === 'available') return t >= toMin(avail.from) && t <= toMin(avail.to);
  return t > toMin(avail.to);
}

export function availabilityLabel(avail) {
  if (!avail) return 'No availability set';
  if (avail.status === 'available') return `Available ${formatTime(avail.from)}–${formatTime(avail.to)}`;
  return `Unavailable until ${formatTime(avail.to)}`;
}
