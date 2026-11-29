import { useEffect, useState } from 'react';
import Page from '../components/Page';
import { Avatar, Button, Icon, StatusBadge, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { depById, dueLabel, statusOf, userById } from '../lib/selectors';
import { stampLabel } from '../lib/time';

export default function TaskDetails() {
  const { snap, me, run } = useStore();
  const nav = useNav();
  const task = snap.tasks.find((t) => t.id === nav.params.id);
  const [comment, setComment] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Opening a task marks its notifications as read.
  const unreadHere = task ? snap.notifications.filter((n) => !n.read && n.taskId === task.id).map((n) => n.id) : [];
  const unreadKey = unreadHere.join(',');
  useEffect(() => {
    if (unreadHere.length) run('markNotificationsRead', { ids: unreadHere });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unreadKey]);

  if (!task) {
    return (
      <Page title="Task not found" back>
        <p>This task no longer exists. It may have been removed by someone in your care circle.</p>
        <Button onClick={() => nav.reset('tasks')}>Back to tasks</Button>
      </Page>
    );
  }

  const status = statusOf(task);
  const dep = task.personal ? null : depById(snap, task.dependentId);
  const owner = task.assigneeId ? userById(snap, task.assigneeId) : null;
  const doneBy = task.completedBy ? userById(snap, task.completedBy) : null;
  const done = status === 'completed';
  const iOwn = task.assigneeId === me.id;
  const coverBy = task.coverRequest ? userById(snap, task.coverRequest.by) : null;

  async function addComment(e) {
    e.preventDefault();
    if (!comment.trim()) return;
    const res = await run('addComment', { id: task.id, text: comment }, { success: 'Comment added.' });
    if (res.ok) setComment('');
  }
  async function remove() {
    const res = await run('deleteTask', { id: task.id }, { success: 'Task deleted.' });
    if (res.ok) nav.backOr('tasks');
  }

  return (
    <Page title={task.title} subtitle={task.description} back eyebrow={<StatusBadge status={status} />}>
      {task.coverRequest && !done && (
        <section className="cover-card" aria-labelledby="cover-h">
          <h2 id="cover-h"><Icon name="swap" size={18} /> {coverBy?.first} can’t make it</h2>
          {task.coverRequest.reason && <p>“{task.coverRequest.reason}”</p>}
          {task.coverRequest.by !== me.id
            ? <Button onClick={() => run('claimTask', { id: task.id }, { success: `Thank you. You’ll cover ${task.title}.` })}>I can cover this</Button>
            : <Button variant="secondary" onClick={() => run('cancelCover', { id: task.id }, { success: 'Cover request cancelled.' })}>Cancel cover request</Button>}
        </section>
      )}

      <section className="info-card" aria-label="Task summary">
        <div className="info-row">{dep ? <Avatar person={dep} size={36} /> : <span className="info-row__icon"><Icon name="user" size={20} /></span>}<div><span className="info-row__label">For</span><span>{dep ? dep.name : 'Just me (only you can see this)'}</span></div></div>
        <div className="info-row"><span className="info-row__icon"><Icon name="clock" size={20} /></span><div><span className="info-row__label">{task.dueTime ? 'Starts and due' : task.by ? 'Due' : 'When'}</span><span>{dueLabel(task)}</span></div></div>
        {dep && <div className="info-row">
          <span className="info-row__icon"><Icon name="users" size={20} /></span>
          <div><span className="info-row__label">Responsible</span><span>{owner ? `${owner.first}${iOwn ? ' (you)' : ''}` : 'Nobody yet. This task needs an owner.'}</span></div>
        </div>}
        {task.repeat !== 'Does not repeat' && <div className="info-row"><span className="info-row__icon"><Icon name="swap" size={20} /></span><div><span className="info-row__label">Repeats</span><span>{task.repeat}</span></div></div>}
      </section>

      {done && (
        <section className="done-card" aria-labelledby="done-h">
          <h2 id="done-h"><Icon name="check" size={20} strokeWidth={3} /> Done: {doneBy?.first ?? 'a caregiver'}, {stampLabel(task.completedOn, task.completedAt)}</h2>
          {task.handoffNote ? <p className="prewrap">{task.handoffNote}</p> : <p className="muted">No handoff note was added.</p>}
          <div className="btn-row">
            {task.completedBy === me.id && <Button variant="secondary" onClick={() => run('undoComplete', { id: task.id }, { success: 'Undone. The task is open again.' })}>Undo</Button>}
            {dep && <Button variant="secondary" onClick={() => nav.reset('updates')}>View shared update</Button>}
          </div>
        </section>
      )}

      {task.instructions && (
        <section className="section" aria-labelledby="ins-h">
          <h2 id="ins-h">Instructions</h2>
          <p className="prewrap">{task.instructions}</p>
        </section>
      )}

      {dep && <section className="section" aria-labelledby="comments-h">
        <h2 id="comments-h">Comments</h2>
        {task.comments.length ? (
          <ul className="plain comments">
            {task.comments.map((c) => {
              const who = userById(snap, c.by);
              return (
                <li key={c.id} className="comment">
                  <Avatar person={who} size={36} />
                  <div className="comment__bubble"><p className="comment__meta">{who?.first} · {stampLabel(c.date, c.at)}</p><p className="prewrap">{c.text}</p></div>
                </li>
              );
            })}
          </ul>
        ) : <p className="muted">No comments yet. Use this space to coordinate details for this task.</p>}
        <form onSubmit={addComment} className="stack">
          <TextField label="Add a comment" multiline rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="e.g. I’ll pick this up on my way home." />
          <Button type="submit" variant="secondary" icon="send" disabled={!comment.trim()}>Post comment</Button>
        </form>
      </section>}

      {!done && (
        <section className="section" aria-label="Task actions">
          <div className="stack">
            <Button onClick={() => nav.go('complete', { id: task.id })}>Mark complete &amp; add note</Button>
            {dep && !owner && <Button variant="secondary" onClick={() => run('claimTask', { id: task.id }, { success: `You’re on it: ${task.title}.` })}>Take this task</Button>}
            {dep && <Button variant="secondary" onClick={() => nav.go('availability', { mode: 'task', taskId: task.id })}>{owner ? 'Reassign to…' : `Assign to…`}</Button>}
            {dep && iOwn && !task.coverRequest && <Button variant="secondary" onClick={() => nav.go('cover', { id: task.id })}>I can’t make it</Button>}
            <Button variant="ghost" icon="edit" onClick={() => nav.go('addTask', { id: task.id })}>Edit task</Button>
            {!confirmDelete
              ? <Button variant="danger" icon="trash" onClick={() => setConfirmDelete(true)}>Delete task</Button>
              : (
                <div className="cover-card" role="group" aria-label="Confirm delete">
                  <p><strong>Delete “{task.title}” for everyone?</strong> {owner && owner.id !== me.id ? `${owner.first} will be told.` : ''} This can’t be undone.</p>
                  <div className="btn-row"><Button variant="danger" onClick={remove}>Yes, delete</Button><Button variant="secondary" onClick={() => setConfirmDelete(false)}>Keep it</Button></div>
                </div>
              )}
          </div>
        </section>
      )}
      {done && <Button variant="secondary" onClick={() => nav.reset('home')}>Back to dashboard</Button>}
    </Page>
  );
}
