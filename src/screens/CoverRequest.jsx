import { useState } from 'react';
import Page from '../components/Page';
import { Button, Icon, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { timeLabel } from '../lib/selectors';
import { relDay } from '../lib/time';

export default function CoverRequest() {
  const { snap, run, dependent: dep } = useStore();
  const nav = useNav();
  const task = snap.tasks.find((t) => t.id === nav.params.id);
  const [reason, setReason] = useState('');
  if (!task) return null;

  async function submit(e) {
    e.preventDefault();
    const res = await run('requestCover', { id: task.id, reason }, { success: `Cover requested. ${dep.first}’s care circle has been notified.` });
    if (res.ok) nav.back();
  }

  return (
    <Page title="I can’t make it" subtitle="Ask someone else in the circle to take this task." back>
      <div className="summary-card">
        <p className="summary-card__title">{task.title}</p>
        <p>{relDay(task.date)}, {timeLabel(task)}</p>
      </div>
      <form onSubmit={submit} className="stack stack--lg">
        <TextField label="What’s going on? (optional)" multiline rows={3} hint="A short reason helps others decide whether they can step in." value={reason} onChange={(e) => setReason(e.target.value)} />
        <p className="banner"><Icon name="info" size={18} /><span>The task stays assigned to you until someone else says “I can cover”.</span></p>
        <div className="stack">
          <Button type="submit">Ask for cover</Button>
          <Button variant="secondary" onClick={nav.back}>Cancel</Button>
        </div>
      </form>
    </Page>
  );
}
