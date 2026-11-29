import { useState } from 'react';
import Page from '../components/Page';
import ErrorSummary, { focusField } from '../components/ErrorSummary';
import { Button, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';

export default function CreateSpace() {
  const { run, setDependentId } = useStore();
  const nav = useNav();
  const [v, setV] = useState({ name: '', relation: '', age: '', myRole: '' });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!v.name.trim()) next.name = 'Enter the name of the person you care for.';
    if (v.age && !/^\d{1,3}$/.test(v.age)) next.age = 'Enter age as a number, or leave it blank.';
    setErrors(next);
    if (Object.keys(next).length) return focusField('space', next);
    const res = await run('createDependent', v, { success: (d) => `Care space created for ${v.name.split(' ')[0]}. Share the invite code from their profile.` });
    if (res.ok) { setDependentId(res.data.id); nav.reset('profile'); }
  }

  return (
    <Page title="Create a care space" subtitle="Each person you care for gets their own space, so details stay separate." back>
      <form onSubmit={submit} noValidate className="stack stack--lg">
        <ErrorSummary errors={errors} prefix="space" />
        <TextField id="space-name" label="Their name" autoComplete="off" value={v.name} onChange={set('name')} error={errors.name} />
        <TextField label="Your relationship to them" hint="For example: Father, Grandmother, Neighbour." value={v.relation} onChange={set('relation')} />
        <TextField id="space-age" label="Age (optional)" inputMode="numeric" value={v.age} onChange={set('age')} error={errors.age} />
        <TextField label="Your role in their care (optional)" hint="For example: Coordinator, Daughter." value={v.myRole} onChange={set('myRole')} />
        <Button type="submit">Create care space</Button>
      </form>
    </Page>
  );
}
