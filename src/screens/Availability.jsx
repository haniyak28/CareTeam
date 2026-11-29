import { useState } from 'react';
import Page from '../components/Page';
import { Avatar, Button, DayTimeline, Icon } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { availabilityFor, availabilityLabel, blockLabel, blocksFor, circleOf, depById, effectiveWindows, taskSpan, windowsFor } from '../lib/selectors';
import { blankDraft } from '../lib/drafts';
import { formatTime, longDate, relDay } from '../lib/time';

/**
 * "Assign to…": who is free at this task's time. Free people come first, then unknown, then busy.
 * Busy people stay selectable (plans change; the warning is explicit) but are visually de-emphasised.
 */
export default function Availability() {
  const { snap, me, dependent: current, draft, setDraft, run } = useStore();
  const nav = useNav();
  const { mode, taskId } = nav.params;
  const task = mode === 'task' ? snap.tasks.find((t) => t.id === taskId) : null;
  const src = task ?? draft ?? blankDraft();
  const title = src.title || 'This task';
  const dep = (task ? depById(snap, task.dependentId) : depById(snap, draft?.dependentId)) ?? current;
  const sp = taskSpan(src);
  const span = `${formatTime(sp.from)}–${formatTime(sp.to)}`;
  const verb = src.assigneeId ? 'Reassign to…' : 'Assign to…';

  const rank = { free: 0, unknown: 1, busy: 2 };
  const people = circleOf(snap, dep)
    .map((c) => {
      const manual = windowsFor(snap, c.id, src.date) ?? null;
      const blocks = blocksFor(snap, c.id, src.date);
      const { status, clash } = availabilityFor(manual, blocks, sp.from, sp.to, task?.id);
      return { ...c, manual, blocks, windows: effectiveWindows(snap, c.id, src.date), status, clash };
    })
    .sort((a, b) => rank[a.status] - rank[b.status] || a.first.localeCompare(b.first));
  const [picked, setPicked] = useState(() => src.assigneeId ?? people.find((p) => p.status === 'free')?.id ?? null);
  const chosen = people.find((p) => p.id === picked);

  async function proceed() {
    if (!chosen) return;
    if (mode === 'task') {
      if (chosen.id === task.assigneeId) return nav.back();
      const res = await run('assignTask', { id: taskId, assigneeId: chosen.id }, { success: `Assigned to ${chosen.first}. ${chosen.first === me.first ? 'It’s on your list.' : `${chosen.first} will be notified.`}` });
      if (res.ok) nav.back();
    } else { setDraft({ assigneeId: chosen.id }); nav.back(); }
  }
  async function leaveUnassigned() {
    if (mode === 'task') {
      const res = await run('assignTask', { id: taskId, assigneeId: null }, { success: 'Task is now unassigned.' });
      if (res.ok) nav.back();
    } else { setDraft({ assigneeId: null }); nav.back(); }
  }

  const label = { free: () => `Free ${span}`, busy: (c) => (c.clash ? `Busy: ${c.clash.title ?? 'another commitment'} ${formatTime(c.clash.from)}–${formatTime(c.clash.to)}` : `Not free ${span}`), unknown: () => 'No availability shared' };
  const groupName = { free: 'Free at this time', unknown: 'Haven’t shared availability', busy: 'Not free at this time' };
  let lastGroup = null;

  return (
    <Page title={verb} subtitle={`${dep.first}’s care circle`} back>
      <p className="pill-tag"><Icon name="calendar" size={16} /> {relDay(src.date)} · {longDate(src.date)} · {src.dueTime ? `${formatTime(src.time)} to ${formatTime(src.dueTime)}` : `${src.by ? 'due by' : 'at'} ${formatTime(src.time)}`}</p>

      <fieldset className="radio-cards">
        <legend className="section-title">Choose someone with time to help</legend>
        <p className="muted">Free time is each person’s saved availability minus the tasks they already have. A task with only one time counts as about an hour.</p>
        {people.map((c) => {
          const header = c.status !== lastGroup ? groupName[c.status] : null;
          lastGroup = c.status;
          return (
            <div key={c.id} className="radio-group-item">
              {header && <p className="group-title">{header}</p>}
              <label className={`radio-card ${picked === c.id ? 'is-selected' : ''} ${c.status === 'busy' ? 'is-dim' : ''}`}>
                <input type="radio" name="caregiver" value={c.id} checked={picked === c.id} onChange={() => setPicked(c.id)} />
                <Avatar person={c} size={48} />
                <span className="radio-card__text">
                  <span className="radio-card__name">{c.first}{c.id === me.id ? ' (you)' : ''}</span>
                  <span className="radio-card__sub">{c.role}</span>
                  <span className="radio-card__sub radio-card__avail">{c.windows ? availabilityLabel(c.windows) : c.blocks.length ? 'Hasn’t shared availability' : availabilityLabel(null)}</span>
                  {c.blocks.length > 0 && <span className="radio-card__sub">{c.blocks.length === 1 ? 'Has 1 task' : `Has ${c.blocks.length} tasks`} that day</span>}
                  <span className={`badge ${c.status === 'free' ? 'badge--completed' : c.status === 'busy' ? 'badge--overdue' : 'badge--upcoming'}`}>
                    <Icon name={c.status === 'free' ? 'check' : c.status === 'busy' ? 'x' : 'clock'} size={14} strokeWidth={3} />
                    {label[c.status](c)}
                  </span>
                  {task?.assigneeId === c.id && <span className="badge badge--selected">Current owner</span>}
                </span>
              </label>
              {(c.windows || c.blocks.length > 0) && (
                <details className="day-detail">
                  <summary>See {c.id === me.id ? 'your' : `${c.first}’s`} day <Icon name="chevron-down" size={16} className="summary-chev" /></summary>
                  <div className="day-detail__body">
                    <DayTimeline windows={c.windows} blocks={c.blocks} marker={sp.from} marker2={sp.to} large />
                    <p className="muted">Green = free. Striped = already booked by a task. The black lines mark when “{title}” would take place ({span}).</p>
                    {c.blocks.length > 0 && <ul className="plain">{c.blocks.map((b) => <li key={`${b.from}${b.to}`}>{blockLabel(b)}</li>)}</ul>}
                  </div>
                </details>
              )}
            </div>
          );
        })}
      </fieldset>

      <div className="my-avail">
        <div>
          <p className="my-avail__title">My availability</p>
          <p className="muted">{relDay(src.date)}: {availabilityLabel(effectiveWindows(snap, me.id, src.date)).toLowerCase()}</p>
        </div>
        <button type="button" className="link" onClick={() => nav.go('myAvailability', { date: src.date })}>Edit <Icon name="chevron-right" size={16} /></button>
      </div>

      <p className={`banner ${chosen?.status === 'busy' ? 'banner--warn' : ''}`} aria-live="polite">
        <Icon name={chosen?.status === 'busy' ? 'alert' : 'info'} size={18} />
        <span>
          {!chosen ? 'Pick someone, or leave the task unassigned for now.'
            : chosen.status === 'free' ? `${chosen.first} is free ${span}. ${chosen.first} will be notified.`
              : chosen.status === 'busy' ? `${chosen.clash ? `${chosen.first} already has ${chosen.clash.title ? `“${chosen.clash.title}”` : 'another commitment'} at ${formatTime(chosen.clash.from)}–${formatTime(chosen.clash.to)}.` : `${chosen.first} isn’t free ${span}.`} You can still assign them, and they’ll be notified, but check with them first.`
                : `${chosen.first} hasn’t shared availability for this day. You can still assign them and they’ll be notified.`}
        </span>
      </p>

      <div className="stack">
        <Button disabled={!chosen} onClick={proceed}>{chosen ? `Assign to ${chosen.first}` : 'Choose a caregiver'}</Button>
        {src.assigneeId && <Button variant="secondary" onClick={leaveUnassigned}>Leave unassigned</Button>}
      </div>
    </Page>
  );
}
