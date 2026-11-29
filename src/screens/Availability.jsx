import { useState } from 'react';
import Page from '../components/Page';
import { Avatar, Button, Icon } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { blankDraft } from '../data/seed';
import { availabilityLabel, caregiverById, currentDependent, currentUser, isFree } from '../lib/selectors';
import { formatTime, longDate, relDay, TODAY } from '../lib/time';

export default function Availability() {
  const { state, dispatch } = useStore();
  const nav = useNav();
  const { mode, taskId } = nav.params;
  const dep = currentDependent(state);
  const user = currentUser(state);
  const task = mode === 'task' ? state.tasks.find((t) => t.id === taskId) : null;
  const src = task ?? state.draft ?? blankDraft();
  const title = src.title || 'This task';
  const isToday = src.date === TODAY;
  const circle = dep.circle.map((id) => caregiverById(state, id));
  const free = (c) => isToday && isFree(state.availability[c.id], src.time);
  const [picked, setPicked] = useState(() => src.assigneeId ?? circle.find(free)?.id ?? null);
  const chosen = picked ? caregiverById(state, picked) : null;

  function proceed() {
    if (!chosen) return;
    if (mode === 'task') dispatch({ type: 'ASSIGN', taskId, caregiverId: chosen.id });
    else dispatch({ type: 'SET_DRAFT', patch: { assigneeId: chosen.id } });
    nav.back();
  }

  return (
    <Page title="Caregiver availability" subtitle={`${dep.first}’s care circle`} back>
      <p className="pill-tag"><Icon name="calendar" size={16} /> {isToday ? 'Today' : relDay(src.date)} · {longDate(src.date)}</p>

      <fieldset className="radio-cards">
        <legend className="section-title">Choose someone with time to help</legend>
        {circle.map((c) => {
          const f = free(c);
          const avail = state.availability[c.id];
          return (
            <label key={c.id} className={`radio-card ${picked === c.id ? 'is-selected' : ''}`}>
              <input type="radio" name="caregiver" value={c.id} checked={picked === c.id} onChange={() => setPicked(c.id)} />
              <Avatar person={c} size={48} />
              <span className="radio-card__text">
                <span className="radio-card__name">{c.first}{c.id === user.id ? ' (you)' : ''}</span>
                <span className="radio-card__sub">{c.role}</span>
                <span className="radio-card__sub radio-card__avail">{availabilityLabel(avail)}</span>
                {isToday && (
                  <span className={`badge ${f ? 'badge--completed' : 'badge--overdue'}`}>
                    <Icon name={f ? 'check' : 'x'} size={14} strokeWidth={3} />
                    {f ? `Free at ${formatTime(src.time)}` : `Not free at ${formatTime(src.time)}`}
                  </span>
                )}
                {task?.assigneeId === c.id && <span className="badge badge--selected">Current owner</span>}
              </span>
            </label>
          );
        })}
      </fieldset>

      <div className="my-avail">
        <div>
          <p className="my-avail__title">My availability</p>
          <p className="muted">{isToday ? 'Today, ' : ''}{availabilityLabel(state.availability[user.id]).toLowerCase()}</p>
        </div>
        <button type="button" className="link" onClick={() => nav.go('myAvailability')}>Edit <Icon name="chevron-right" size={16} /></button>
      </div>

      <p className="info" aria-live="polite">
        <Icon name="clock" size={18} />
        <span>
          {title} is due {isToday ? 'today' : relDay(src.date).toLowerCase()} {src.by ? 'by' : 'at'} {formatTime(src.time)}.{' '}
          {!isToday ? 'Shared availability is only set for today in this prototype, so check with your team.'
            : chosen ? (free(chosen) ? `${chosen.first}’s availability covers this time.` : `${chosen.first} isn’t free at this time, but you can still assign them.`)
              : 'Nobody is free at this time. Pick someone anyway, or leave it unassigned.'}
        </span>
      </p>

      <div className="stack">
        <Button disabled={!chosen} onClick={proceed}>{chosen ? `Continue with ${chosen.first}` : 'Choose a caregiver'}</Button>
        {mode === 'draft' && src.assigneeId && (
          <Button variant="secondary" onClick={() => { dispatch({ type: 'SET_DRAFT', patch: { assigneeId: null } }); nav.back(); }}>Leave unassigned</Button>
        )}
      </div>
    </Page>
  );
}
