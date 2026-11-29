// The prototype runs on a fixed "demo day" so the seeded data always makes sense.
export const TODAY = '2026-06-16'; // Tuesday
const BASE_MINUTES = 9 * 60 + 41; // 9:41 AM, matching the low-fi screens
const loadedAt = Date.now();

/** Demo "now" in minutes since midnight; advances in real time after load. */
export const nowMinutes = () => BASE_MINUTES + Math.floor((Date.now() - loadedAt) / 60000);

export const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const minToHHMM = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export function formatTime(hhmm) {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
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
export const dayDiff = (s) => Math.round((parseDate(s) - parseDate(TODAY)) / 86400000);
export const weekdayName = (s) => DAYS[parseDate(s).getDay()];
export const weekdayShort = (s) => weekdayName(s).slice(0, 3);
export const monthName = (s) => MONTHS[parseDate(s).getMonth()];
export const dayOfMonth = (s) => parseDate(s).getDate();

/** "Tuesday, 16 June" */
export const longDate = (s) => `${weekdayName(s)}, ${dayOfMonth(s)} ${monthName(s)}`;
/** "TUESDAY, 16 JUNE 2026" */
export const headerDate = (s) => `${longDate(s)} ${parseDate(s).getFullYear()}`.toUpperCase();

export function relDay(s) {
  const d = dayDiff(s);
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  if (d === -1) return 'Yesterday';
  return `${weekdayShort(s)}, ${dayOfMonth(s)} ${monthName(s)}`;
}

/** Start of the Monday-first week containing the date. */
export function weekStart(s) {
  const d = parseDate(s);
  const offset = (d.getDay() + 6) % 7;
  return addDays(s, -offset);
}

/** Label for a timestamp stored as a demo minute-of-day. */
export function stampLabel(date, minutes) {
  if (date === TODAY && nowMinutes() - minutes < 2 && nowMinutes() >= minutes) return 'Just now';
  const day = date === TODAY ? 'Today' : relDay(date);
  return `${day}, ${formatMinutes(minutes)}`;
}
export function clockLabel(date, minutes) {
  if (date === TODAY && nowMinutes() - minutes < 2 && nowMinutes() >= minutes) return 'Just now';
  return formatMinutes(minutes);
}

export function greeting() {
  const m = nowMinutes();
  if (m < 12 * 60) return 'Good morning';
  if (m < 17 * 60) return 'Good afternoon';
  return 'Good evening';
}
