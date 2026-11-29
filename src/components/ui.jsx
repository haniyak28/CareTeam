import { useId } from 'react';
import { STATUS_LABEL } from '../lib/selectors';

const ICONS = {
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />,
  home: (<><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 22V12h6v10" /></>),
  calendar: (<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>),
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  chat: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  user: (<><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>),
  users: (<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="M20 6L9 17l-5-5" />,
  'chevron-left': <path d="M15 18l-6-6 6-6" />,
  'chevron-right': <path d="M9 18l6-6-6-6" />,
  'chevron-down': <path d="M6 9l6 6 6-6" />,
  clock: (<><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>),
  alert: (<><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4M12 17h.01" /></>),
  bell: (<><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></>),
  pill: (<><path d="M10.5 20.5a4.95 4.95 0 0 1-7-7l10-10a4.95 4.95 0 0 1 7 7z" /><path d="M8.5 8.5l7 7" /></>),
  phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />,
  car: (<><path d="M5 17h14v-5l-2-5H7l-2 5z" /><circle cx="7.5" cy="17" r="1.5" /><circle cx="16.5" cy="17" r="1.5" /></>),
  cart: (<><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" /></>),
  bag: (<><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><path d="M3 6h18M16 10a4 4 0 0 1-8 0" /></>),
  edit: (<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></>),
  star: <path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3-6.2 3.3L7 14.2 2 9.3l6.9-1z" />,
  logout: (<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></>),
  swap: <path d="M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3" />,
  settings: (<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>),
  x: <path d="M18 6L6 18M6 6l12 12" />,
  trash: (<><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /></>),
  copy: (<><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>),
  info: (<><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></>),
  send: <path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" />,
};

export function Icon({ name, size = 22, strokeWidth = 2, className = '' }) {
  return (
    <svg
      className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false"
    >
      {ICONS[name]}
    </svg>
  );
}

export const CATEGORY_ICON = {
  Appointment: 'calendar', Medication: 'pill', Transport: 'car', Groceries: 'cart', Errands: 'bag', Other: 'list',
};

/** Decorative: the person's name is always written next to it. */
export function Avatar({ person, size = 40 }) {
  const initials = (person?.name ?? '?').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span className="avatar" style={{ width: size, height: size, background: person?.color ?? '#46605C', fontSize: size * 0.38 }} aria-hidden="true">
      {initials}
    </span>
  );
}

const STATUS_ICON = { completed: 'check', overdue: 'alert', cover: 'swap', unassigned: 'user', 'in-progress': 'clock', upcoming: 'clock' };

/** Status is conveyed by icon + word + colour, never colour alone. */
export function StatusBadge({ status, label }) {
  return (
    <span className={`badge badge--${status}`}>
      <Icon name={STATUS_ICON[status]} size={14} strokeWidth={2.5} />
      {label ?? STATUS_LABEL[status]}
    </span>
  );
}

const DAY_START = 6 * 60;
const DAY_END = 22 * 60;
const pct = (min) => `${Math.min(100, Math.max(0, ((min - DAY_START) / (DAY_END - DAY_START)) * 100))}%`;
const toM = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

/** A person's day as a bar from 6 AM to 10 PM: shaded = free, line = the task's time. Decorative; text sits beside it. */
export function DayTimeline({ windows, blocks, marker, marker2, large = false }) {
  return (
    <div className={`timeline ${large ? 'timeline--lg' : ''}`} aria-hidden="true">
      <div className="timeline__track">
        {(windows ?? []).map((w) => (
          <span key={w.from} className="timeline__free" style={{ left: pct(toM(w.from)), width: `calc(${pct(toM(w.to))} - ${pct(toM(w.from))})` }} />
        ))}
        {(blocks ?? []).map((b) => (
          <span key={`${b.from}-${b.to}`} className="timeline__block" style={{ left: pct(toM(b.from)), width: `calc(${pct(toM(b.to))} - ${pct(toM(b.from))})` }} />
        ))}
        {marker && <span className="timeline__marker" style={{ left: pct(toM(marker)) }} />}
        {marker2 && <span className="timeline__marker" style={{ left: pct(toM(marker2)) }} />}
      </div>
      {large && (
        <div className="timeline__ticks">
          {['6 AM', '9 AM', '12 PM', '3 PM', '6 PM', '9 PM'].map((t) => (<span key={t}>{t}</span>))}
        </div>
      )}
    </div>
  );
}

export function Button({ variant = 'primary', icon, children, className = '', ...props }) {
  return (
    <button type="button" className={`btn btn--${variant} ${className}`} {...props}>
      {icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  );
}

export function TextField({ label, hint, error, multiline, className = '', id: idProp, ...props }) {
  const generated = useId();
  const id = idProp ?? generated;
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;
  const Tag = multiline ? 'textarea' : 'input';
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {hint && <p className="field__hint" id={`${id}-hint`}>{hint}</p>}
      <Tag id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} {...props} />
      {error && (
        <p className="field__error" id={`${id}-err`}>
          <Icon name="alert" size={16} /> {error}
        </p>
      )}
    </div>
  );
}

export function SelectField({ label, options, ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="select-wrap">
        <select id={id} {...props}>
          {options.map((o) => { const v = typeof o === 'string' ? { value: o, label: o } : o; return (<option key={v.value} value={v.value}>{v.label}</option>); })}
        </select>
        <Icon name="chevron-down" size={18} className="select-wrap__chevron" />
      </div>
    </div>
  );
}

/** Native radio inputs styled as a segmented control, so arrow-key navigation just works. */
export function Segmented({ legend, name, options, value, onChange, hideLegend }) {
  return (
    <fieldset className="segmented">
      <legend className={hideLegend ? 'sr-only' : ''}>{legend}</legend>
      <div className="segmented__row">
        {options.map((o) => (
          <label key={String(o.value)} className="segmented__opt">
            <input type="radio" name={name} value={String(o.value)} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Filter chips: a labelled group of toggle buttons. */
export function FilterChips({ label, options, value, onChange }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" className="chip" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
          {o.count !== undefined && <span className="chip__count"> {o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Checkbox({ children, ...props }) {
  return (
    <label className="check">
      <input type="checkbox" {...props} />
      <span className="check__box" aria-hidden="true"><Icon name="check" size={16} strokeWidth={3.5} /></span>
      <span>{children}</span>
    </label>
  );
}
