// Pure date/time helpers shared by the server, the in-browser backend and the UI.
// Dates are 'YYYY-MM-DD' strings, times are 'HH:MM', and "minutes" means minutes since midnight.

export const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
export const minToHHMM = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export function formatTime(hhmm) {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}
export const formatMinutes = (min) => formatTime(minToHHMM(min));

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function toDateStr(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function addDays(s, n) {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}
export const daysBetween = (from, to) => Math.round((parseDate(to) - parseDate(from)) / 86400000);
export const weekdayName = (s) => DAYS[parseDate(s).getDay()];
export const weekdayShort = (s) => weekdayName(s).slice(0, 3);
export const monthName = (s) => MONTHS[parseDate(s).getMonth()];
export const dayOfMonth = (s) => parseDate(s).getDate();
export const yearOf = (s) => parseDate(s).getFullYear();
export const longDate = (s) => `${weekdayName(s)}, ${dayOfMonth(s)} ${monthName(s)}`;

/** Start (Monday) of the week containing `s`. */
export function weekStart(s) {
  const offset = (parseDate(s).getDay() + 6) % 7;
  return addDays(s, -offset);
}

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Turn an anchored demo clock into the current { date, minutes }. */
export function clockNow(clock, nowMs = Date.now()) {
  const total = clock.minutes + Math.floor((nowMs - clock.anchorMs) / 60000);
  return { date: addDays(clock.date, Math.floor(total / 1440)), minutes: total % 1440 };
}

/** Sortable key for a (date, time) pair. */
export const stamp = (date, time) => `${date}T${time}`;
