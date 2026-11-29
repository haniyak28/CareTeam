import { useState } from 'react';
import Page from '../components/Page';
import { Button, Checkbox, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';

export default function ShareUpdate() {
  const { dependent: dep, run } = useStore();
  const nav = useNav();
  const [text, setText] = useState('');
  const [important, setImportant] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (!text.trim()) { setError('Write what you’d like the team to know.'); document.getElementById('update-text')?.focus(); return; }
    const res = await run('postUpdate', { dependentId: dep.id, text, important }, { success: 'Update shared with the care circle.' });
    if (res.ok) nav.backOr('updates');
  }

  return (
    <Page title="Share an update" subtitle={`Tell ${dep.first}’s care circle what happened or what changed.`} back>
      <form onSubmit={submit} className="stack stack--lg" noValidate>
        <TextField id="update-text" label="Your update" multiline rows={5} value={text} error={error}
          placeholder="e.g. Doctor lowered his evening dose to 2.5 mg, starting tonight."
          onChange={(e) => { setText(e.target.value); if (error) setError(''); }} />
        <Checkbox checked={important} onChange={(e) => setImportant(e.target.checked)}>Important: notify the whole care team</Checkbox>
        <Button type="submit">Post update</Button>
      </form>
    </Page>
  );
}
