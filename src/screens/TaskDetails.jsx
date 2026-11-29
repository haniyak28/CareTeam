import { useEffect } from 'react';
import Page from '../components/Page';
import { Avatar, Button, Icon, StatusBadge } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { caregiverById, dependentById, displayStatus, dueLabel, currentUser } from '../lib/selectors';
import { stampLabel } from '../lib/time';

export default function TaskDetails() {
  const { state, dispatch } = useStore();
  const nav = useNav();
  const user = currentUser(state);
  const task = state.tasks.find((t) => t.id === nav.params.id);

  useEffect(() => {
    if (task) dispatch({ type: 'DISMISS_NOTICE', taskId: task.id, userId: user.id });
  }, [task?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!task) {
    return (
      <Page title="Task not found" back>
        <p>This task no longer exists.</p>
        <Button onClick={() => nav.reset('tasks')}>Back to tasks</Button>
      </Page>
    );
  }

  const status = displayStatus(task);
  const dep = dependentById(state, task.dependentId);
  const owner = task.assigneeId ? caregiverById(state, task.assigneeId) : null;
  const doneBy = task.completedBy ? caregiverById(state, task.completedBy) : null;
  const done = status === 'completed';

  return (
    <Page title={task.title} subtitle={task.description} back titleExtra={null} eyebrow={<StatusBadge status={status} />}>
      <section className="info-card" aria-label="Task summary">
        <div className="info-row"><Avatar person={dep} size={36} /><div><span className="info-row__label">For</span><span>{dep.name}</span></div></div>
        <div className="info-row"><span className="info-row__icon"><Icon name="clock" size={20} /></span><div><span className="info-row__label">{task.by ? 'Due' : 'When'}</span><span>{dueLabel(task)}</span></div></div>
        <div className="info-row">
          <span className="info-row__icon"><Icon name="users" size={20} /></span>
          <div><span className="info-row__label">Responsible</span><span>{owner ? `${owner.first} · Assigned caregiver` : 'Nobody yet. This task needs an owner.'}</span></div>
        </div>
        {task.repeat !== 'Does not repeat' && <div className="info-row"><span className="info-row__icon"><Icon name="swap" size={20} /></span><div><span className="info-row__label">Repeats</span><span>{task.repeat}</span></div></div>}
      </section>

      {done && (
        <section className="done-card" aria-labelledby="done-h">
          <h2 id="done-h"><Icon name="check" size={20} strokeWidth={3} /> Completed by {doneBy?.first ?? 'a caregiver'} · {stampLabel(task.completedOn, task.completedAt)}</h2>
          {task.handoffNote ? <p className="prewrap">{task.handoffNote}</p> : <p className="muted">No handoff note was added.</p>}
        </section>
      )}

      {task.instructions && (
        <section className="section" aria-labelledby="ins-h">
          <h2 id="ins-h">{task.category === 'Appointment' && task.id === 't-dental' ? 'Booking instructions' : task.category === 'Medication' || task.id === 't-rx' ? 'Pickup instructions' : 'Instructions'}</h2>
          <p className="prewrap">{task.instructions}</p>
        </section>
      )}

      <section className="section" aria-labelledby="notes-h">
        <h2 id="notes-h">Care team notes</h2>
        {task.notes.length ? (
          <ul className="notes">
            {task.notes.map((n, i) => (
              <li key={i}>
                <p className="notes__meta">{caregiverById(state, n.by)?.first} · {stampLabel(n.date, n.at)}</p>
                <p>{n.text}</p>
              </li>
            ))}
          </ul>
        ) : <p className="muted">No notes yet.</p>}
      </section>

      <div className="stack sticky-action sticky-action--stack">
        {!done ? (
          <>
            <Button onClick={() => nav.go('complete', { id: task.id })}>Mark complete &amp; add note</Button>
            <Button variant="secondary" onClick={() => nav.go('availability', { mode: 'task', taskId: task.id })}>{owner ? 'Edit or reassign' : 'Assign to a caregiver'}</Button>
          </>
        ) : (
          <Button variant="secondary" onClick={() => nav.reset('tasks')}>Back to tasks</Button>
        )}
      </div>
    </Page>
  );
}
