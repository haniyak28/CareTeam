// Shared helpers + the app's view of the (demo) clock, which the server/backend owns.
import { addDays } from '../../shared/time.js';

export * from '../../shared/time.js';

let clock = { date: '2026-01-01', minutes: 9 * 60 + 41, receivedAt: 0 };

/** Called with the `clock` of every state snapshot from the backend. */
export function setClock(c) {
  clock = { date: c.date, minutes: c.minutes, receivedAt: Date.now() };
}

/** Current demo time: { date, minutes }, advancing in real time between snapshots. */
export function now() {
  const total = clock.minutes + Math.floor((Date.now() - clock.receivedAt) / 60000);
  return { date: addDays(clock.date, Math.floor(total / 1440)), minutes: total % 1440 };
}
export const today = () => now().date;

export const relDay = (s) => {
  const d = Math.round((new Date(`${s}T00:00`) - new Date(`${today()}T00:00`)) / 86400000);
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  if (d === -1) return 'Yesterday';
  return `${new Date(`${s}T00:00`).toLocaleDateString('en-CA', { weekday: 'short' })}, ${new Date(`${s}T00:00`).getDate()} ${new Date(`${s}T00:00`).toLocaleDateString('en-CA', { month: 'long' })}`;
};

export const headerDate = (s) => {
  const d = new Date(`${s}T00:00`);
  return `${d.toLocaleDateString('en-CA', { weekday: 'long' })}, ${d.getDate()} ${d.toLocaleDateString('en-CA', { month: 'long' })} ${d.getFullYear()}`.toUpperCase();
};

/** Label for a stored (date, minutes) stamp: "Just now", "4:12 PM", "Yesterday, 4:12 PM". */
export function stampLabel(date, minutes, { withDay = true } = {}) {
  const n = now();
  if (date === n.date && n.minutes >= minutes && n.minutes - minutes < 2) return 'Just now';
  const t = `${Math.floor(minutes / 60) % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${minutes >= 720 ? 'PM' : 'AM'}`;
  return withDay && date !== n.date ? `${relDay(date)}, ${t}` : withDay ? `Today, ${t}` : t;
}

export function greeting() {
  const m = now().minutes;
  if (m < 12 * 60) return 'Good morning';
  if (m < 17 * 60) return 'Good afternoon';
  return 'Good evening';
}
