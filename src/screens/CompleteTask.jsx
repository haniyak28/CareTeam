import { useState } from 'react';
import Page from '../components/Page';
import { Button, Checkbox, Icon, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { currentUser, dependentById } from '../lib/selectors';
import { formatMinutes, nowMinutes } from '../lib/time';

export default function CompleteTask() {
  const { state, dispatch } = useStore();
  const nav = useNav();
  const user = currentUser(state);
  const task = state.tasks.find((t) => t.id === nav.params.id);
  const [note, setNote] = useState('');
  const [share, setShare] = useState(true);
  if (!task) return null;
  const dep = dependentById(state, task.dependentId);
  const others = dep.circle.filter((id) => id !== user.id).map((id) => state.caregivers.find((c) => c.id === id)?.first).filter(Boolean);
  const list = others.length > 1 ? `${others.slice(0, -1).join(', ')} and ${others[others.length - 1]}` : others[0] ?? 'the care team';

  function submit(e) {
    e.preventDefault();
    dispatch({ type: 'COMPLETE', taskId: task.id, note, share });
    nav.reset('home');
  }

  return (
    <Page title="Complete task" subtitle={`Share the details with ${dep.first}’s care circle.`} back>
      <div className="summary-card summary-card--ok">
        <Icon name="check" size={22} strokeWidth={3} />
        <div>
          <p className="summary-card__title">{task.title}</p>
          <p>{dep.name}</p>
          <p>Completing as {user.first} · Today, {formatMinutes(nowMinutes())}</p>
        </div>
      </div>
      <form onSubmit={submit} className="stack stack--lg">
        <TextField
          label="Add a handoff note" multiline rows={5}
          hint="Let everyone know what was done and where to find anything they might need."
          placeholder="e.g. Collected both refills. Left them in Dad’s kitchen cabinet."
          value={note} onChange={(e) => setNote(e.target.value)}
        />
        <Checkbox checked={share} onChange={(e) => setShare(e.target.checked)}>Share with {list}</Checkbox>
        <p className="muted">The task will be marked completed{share ? ', and your note will appear in everyone’s updates' : '. Your note stays on the task only'}.</p>
        <div className="stack">
          <Button type="submit">Complete &amp; share note</Button>
          <Button variant="secondary" onClick={() => nav.back()}>Back to task</Button>
        </div>
      </form>
    </Page>
  );
}
