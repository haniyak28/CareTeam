import { useState } from 'react';
import Page from '../components/Page';
import { Avatar, Button, Icon, SelectField, Segmented, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { blankDraft, CATEGORIES, REPEATS } from '../data/seed';
import { caregiverById, currentDependent } from '../lib/selectors';

export default function AddTask() {
  const { state, dispatch } = useStore();
  const nav = useNav();
  const dep = currentDependent(state);
  const draft = state.draft ?? blankDraft();
  const [errors, setErrors] = useState({});
  const set = (patch) => dispatch({ type: 'SET_DRAFT', patch });
  const assignee = draft.assigneeId ? caregiverById(state, draft.assigneeId) : null;

  function save(e) {
    e.preventDefault();
    const next = {};
    if (!draft.title.trim()) next.title = 'Give the task a short title.';
    if (!draft.date) next.date = 'Choose a date.';
    if (!draft.time) next.time = 'Choose a time.';
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      document.getElementById(`task-${first}`)?.focus();
      return;
    }
    dispatch({ type: 'ADD_TASK', task: { ...draft, title: draft.title.trim() } });
    nav.reset('tasks');
  }

  const errorList = Object.entries(errors);
  return (
    <Page title="Add a task" subtitle="A few details keep everyone in sync." back>
      <form onSubmit={save} noValidate className="stack stack--lg">
        {errorList.length > 0 && (
          <div className="error-summary" role="alert">
            <strong>Please fix {errorList.length === 1 ? 'one thing' : `${errorList.length} things`}:</strong>
            <ul>{errorList.map(([k, m]) => (<li key={k}><a href={`#task-${k}`} onClick={(e) => { e.preventDefault(); document.getElementById(`task-${k}`)?.focus(); }}>{m}</a></li>))}</ul>
          </div>
        )}
        <TextField id="task-title" label="Task title" placeholder="e.g. Prescription pickup" value={draft.title} onChange={(e) => set({ title: e.target.value })} error={errors.title} autoComplete="off" />
        <TextField label="Description" multiline rows={2} placeholder="e.g. Collect Robert’s monthly refills" value={draft.description} onChange={(e) => set({ description: e.target.value })} />

        <div className="field">
          <span className="label">For</span>
          <div className="static-row"><Avatar person={dep} size={32} /><span>{dep.name}</span>
            <button type="button" className="link" onClick={() => nav.go('dependents')}>Change</button>
          </div>
        </div>
        <SelectField label="Category" options={CATEGORIES} value={draft.category} onChange={(e) => set({ category: e.target.value })} />

        <div className="row">
          <TextField id="task-date" label="Date" type="date" value={draft.date} onChange={(e) => set({ date: e.target.value })} error={errors.date} />
          <TextField id="task-time" label="Time" type="time" value={draft.time} onChange={(e) => set({ time: e.target.value })} error={errors.time} />
        </div>
        <Segmented legend="The time means" name="by" value={draft.by} onChange={(v) => set({ by: v })} options={[{ value: true, label: 'Due by' }, { value: false, label: 'Starts at' }]} />

        <div className="field">
          <span className="label" id="assign-label">Assign to</span>
          <button type="button" className="select-like" aria-labelledby="assign-label assign-value" onClick={() => nav.go('availability', { mode: 'draft' })}>
            {assignee ? <Avatar person={assignee} size={32} /> : <Icon name="users" size={22} />}
            <span id="assign-value">{assignee ? `${assignee.first} · ${assignee.role}` : 'Choose a caregiver'}</span>
            <Icon name="chevron-right" size={20} />
          </button>
          <p className="field__hint field__hint--after">You’ll see who’s free at this time. You can also leave it unassigned for now.</p>
        </div>

        <TextField label="Instructions" multiline rows={3} placeholder="Pharmacy, refills and pickup details…" value={draft.instructions} onChange={(e) => set({ instructions: e.target.value })} />
        <SelectField label="Repeat" options={REPEATS} value={draft.repeat} onChange={(e) => set({ repeat: e.target.value })} />
        <Button type="submit">Save task</Button>
      </form>
    </Page>
  );
}
