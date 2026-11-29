import { useState } from 'react';
import Page from '../components/Page';
import { Button, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';

export default function JoinSpace() {
  const { run, setDependentId } = useStore();
  const nav = useNav();
  const [code, setCode] = useState('');
  const [role, setRole] = useState('');
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (!code.trim()) { setError('Enter the invite code you were given.'); document.getElementById('join-code')?.focus(); return; }
    setError('');
    const res = await run('joinDependent', { code, role }, { success: 'You joined the care circle.' });
    if (res.ok) { setDependentId(res.data.id); nav.reset('home'); }
    else { setError(res.error); document.getElementById('join-code')?.focus(); }
  }

  return (
    <Page title="Join a care circle" subtitle="Ask a family member for the invite code shown on their profile." back>
      <form onSubmit={submit} noValidate className="stack stack--lg">
        <TextField id="join-code" label="Invite code" autoComplete="off" autoCapitalize="characters" value={code} onChange={(e) => { setCode(e.target.value); setError(''); }} error={error} />
        <TextField label="Your role (optional)" hint="For example: Son, Neighbour, Nurse." value={role} onChange={(e) => setRole(e.target.value)} />
        <Button type="submit">Join care circle</Button>
      </form>
    </Page>
  );
}
