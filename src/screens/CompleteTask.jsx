import { useState } from 'react';
import Page from '../components/Page';
import { Button, Checkbox, Icon, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { circleOf, depById } from '../lib/selectors';
import { formatMinutes, now } from '../lib/time';

export default function CompleteTask() {
  const { snap, me, run } = useStore();
  const nav = useNav();
  const task = snap.tasks.find((t) => t.id === nav.params.id);
  const [note, setNote] = useState('');
  const [share, setShare] = useState(true);
  if (!task) return null;
  const dep = task.personal ? null : depById(snap, task.dependentId);
  const others = (dep ? circleOf(snap, dep) : []).filter((c) => c.id !== me.id).map((c) => c.first);
  const list = others.length > 1 ? `${others.slice(0, -1).join(', ')} and ${others[others.length - 1]}` : others[0] ?? 'the care team';

  async function submit(e) {
    e.preventDefault();
    const res = await run('completeTask', { id: task.id, note, share }, {
      success: (d) => d.summary,
      undo: () => () => run('undoComplete', { id: task.id }, { success: 'Undone. The task is open again.' }),
    });
    if (res.ok) nav.replaceAll([{ name: 'tasks' }, { name: 'task', params: { id: task.id } }]);
  }

  return (
    <Page title="Complete task" subtitle={dep ? `Share the details with ${dep.first}’s care circle.` : 'Add a note for yourself if you like.'} back>
      <div className="summary-card summary-card--ok">
        <Icon name="check" size={22} strokeWidth={3} />
        <div>
          <p className="summary-card__title">{task.title}</p>
          <p>{dep ? dep.name : 'Just for you'}</p>
          <p>Completing as {me.first} · Today, {formatMinutes(now().minutes)}</p>
        </div>
      </div>
      <form onSubmit={submit} className="stack stack--lg">
        <TextField label={dep ? 'Add a handoff note' : 'Add a note (optional)'} multiline rows={5} hint={dep ? 'Let everyone know what was done and where to find anything they might need.' : undefined}
          placeholder="e.g. Collected both refills. Left them in Dad’s kitchen cabinet." value={note} onChange={(e) => setNote(e.target.value)} />
        {dep && <Checkbox checked={share} onChange={(e) => setShare(e.target.checked)}>Share with {list}</Checkbox>}
        <p className="muted">{dep ? `The task will be marked completed${share ? ', and your note will appear in everyone’s updates' : '. Your note stays on the task only'}.` : 'The task will be marked completed. Nobody else is told.'}</p>
        <div className="stack">
          <Button type="submit">{dep ? 'Complete & share note' : 'Mark complete'}</Button>
          <Button variant="secondary" onClick={nav.back}>Back to task</Button>
        </div>
      </form>
    </Page>
  );
}
