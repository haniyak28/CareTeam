import { useState } from 'react';
import Page from '../components/Page';
import { Button, DayTimeline, Icon, Segmented, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { availabilityLabel, blockLabel, blocksFor, effectiveWindows, windowsFor } from '../lib/selectors';
import { longDate, relDay, toMin, today } from '../lib/time';

const DEFAULT = { from: '09:00', to: '17:00' };
/** A sensible next window: starts where the last one ends, two hours long, capped before midnight. */
function nextWindow(list) {
  const last = list[list.length - 1];
  const start = Math.min(last?.to ? toMin(last.to) : 9 * 60, 22 * 60);
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  return { from: fmt(start), to: fmt(Math.min(start + 120, 23 * 60 + 59)) };
}

export default function MyAvailability() {
  const { snap, me, dependent: dep, run } = useStore();
  const nav = useNav();
  const [date, setDate] = useState(nav.params.date ?? today());
  const saved = windowsFor(snap, me.id, date);
  const blocks = blocksFor(snap, me.id, date);
  const left = effectiveWindows(snap, me.id, date);
  const [status, setStatus] = useState(saved && !saved.length ? 'unavailable' : 'available');
  const [wins, setWins] = useState(saved?.length ? saved : [DEFAULT]);
  const [error, setError] = useState('');

  function changeDate(d) {
    setDate(d);
    const s = windowsFor(snap, me.id, d);
    setStatus(s && !s.length ? 'unavailable' : 'available');
    setWins(s?.length ? s : [DEFAULT]);
    setError('');
  }
  const update = (i, patch) => setWins((w) => w.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  async function save(e) {
    e.preventDefault();
    const windows = status === 'available' ? wins : [];
    for (const w of windows) {
      if (!w.from || !w.to || toMin(w.to) <= toMin(w.from)) { setError('Each “To” time must be after its “From” time.'); return; }
    }
    const sorted = [...windows].sort((a, b) => toMin(a.from) - toMin(b.from));
    if (sorted.some((w, i) => i && toMin(w.from) < toMin(sorted[i - 1].to))) { setError('Time windows can’t overlap.'); return; }
    setError('');
    const res = await run('setAvailability', { date, windows: sorted }, { success: 'Availability saved. Your care circle can plan around it.' });
    if (res.ok) nav.back();
  }

  return (
    <Page title="My availability" subtitle={`${me.first} · Visible to ${dep.first}’s care circle`} back>
      <TextField label="Day" type="date" value={date} onChange={(e) => e.target.value && changeDate(e.target.value)} hint={`${relDay(date)} · ${longDate(date)}`} />
      <div className="summary-card" aria-live="polite">
        <p className="summary-card__title">{blocks.length ? `Free after your tasks: ${availabilityLabel(left).replace(/^Available /, '').replace('Hasn’t shared availability', 'nothing saved yet')}` : availabilityLabel(saved)}</p>
        {(saved?.length > 0 || blocks.length > 0) && <DayTimeline windows={left} blocks={blocks} large />}
        {blocks.length > 0 ? (
          <>
            <p>Your tasks take this time, so others see you as busy then. It updates by itself when tasks change.</p>
            <ul className="plain">{blocks.map((b) => <li key={`${b.from}${b.to}`}>{blockLabel(b)}</li>)}</ul>
          </>
        ) : <p>No tasks that day. The time you save here is what others see.</p>}
      </div>
      <form onSubmit={save} className="stack stack--lg" noValidate>
        <Segmented legend="My free time on this day" name="status" value={status} onChange={setStatus} options={[{ value: 'available', label: 'Available' }, { value: 'unavailable', label: 'Unavailable all day' }]} />
        {status === 'available' && (
          <div className="repeater">
            {wins.map((w, i) => (
              <div className="repeater__row" key={i}>
                <div className="row">
                  <TextField id={`avail-from-${i}`} label={`From${wins.length > 1 ? ` (${i + 1})` : ''}`} type="time" value={w.from} onChange={(e) => update(i, { from: e.target.value })} />
                  <TextField id={`avail-to-${i}`} label={`To${wins.length > 1 ? ` (${i + 1})` : ''}`} type="time" value={w.to} onChange={(e) => update(i, { to: e.target.value })} />
                </div>
                {wins.length > 1 && <Button variant="ghost" className="repeater__remove" aria-label={`Remove time window ${i + 1}`} onClick={() => setWins((x) => x.filter((_, j) => j !== i))}><Icon name="trash" size={20} /></Button>}
              </div>
            ))}
            {wins.length < 4 && <Button variant="secondary" icon="plus" onClick={() => setWins((x) => [...x, nextWindow(x)])}>Add another time</Button>}
          </div>
        )}
        {error && <p className="field__error" role="alert"><Icon name="alert" size={16} /> {error}</p>}
        <Button type="submit">Save availability</Button>
      </form>
    </Page>
  );
}
