import { useState } from 'react';
import Page from '../components/Page';
import ErrorSummary, { focusField } from '../components/ErrorSummary';
import { Avatar, Button, Icon, SelectField, Segmented, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { blankDraft } from '../lib/drafts';
import { depById, userById, roleIn } from '../lib/selectors';
import { CATEGORIES, REPEATS } from '../../shared/engine.js';

/** Add a task (state kept in the shared draft so it survives the assign screen) or edit one (params.id). */
export default function AddTask() {
  const { snap, me, dependent: dep, draft, setDraft, run } = useStore();
  const nav = useNav();
  const editing = nav.params.id ? snap.tasks.find((t) => t.id === nav.params.id) : null;
  const [local, setLocal] = useState(() => (editing ? { personal: editing.personal, title: editing.title, description: editing.description, category: editing.category, date: editing.date, time: editing.time, by: editing.by, instructions: editing.instructions, repeat: editing.repeat } : null));
  const [errors, setErrors] = useState({});
  const [adding, setAdding] = useState(false);
  const [newCat, setNewCat] = useState('');
  const [catError, setCatError] = useState('');
  const v = editing ? local : draft ?? blankDraft();
  const set = (patch) => (editing ? setLocal((x) => ({ ...x, ...patch })) : setDraft(patch));
  const taskDep = editing ? depById(snap, editing.dependentId) : depById(snap, v.dependentId) ?? dep;
  const assignee = !editing && v.assigneeId ? userById(snap, v.assigneeId) : null;
  const forValue = v.personal ? 'me' : taskDep?.id;
  // Switching who the task is for happens right here, so nothing is lost and no extra screen is needed.
  const setFor = (id) => set(id === 'me' ? { personal: true, dependentId: null, assigneeId: null } : { personal: false, dependentId: id, assigneeId: null });

  const mine = me.categories ?? [];
  const categories = [...CATEGORIES, ...mine, ...(v.category && ![...CATEGORIES, ...mine].includes(v.category) ? [v.category] : [])];
  async function addCategory() {
    const res = await run('addCategory', { name: newCat });
    if (res.ok) { set({ category: res.data.name }); setAdding(false); setNewCat(''); setCatError(''); }
    else { setCatError(res.error); document.getElementById('task-newcat')?.focus(); }
  }

  async function save(e) {
    e.preventDefault();
    const next = {};
    if (!v.title.trim()) next.title = 'Give the task a short title.';
    if (!v.date) next.date = 'Choose a date.';
    if (!v.time) next.time = 'Choose a time.';
    setErrors(next);
    if (Object.keys(next).length) return focusField('task', next);
    if (editing) {
      const res = await run('updateTask', { id: editing.id, ...v, title: v.title.trim() }, { success: 'Task updated.' });
      if (res.ok) nav.back();
      return;
    }
    const res = await run('addTask', { ...v, title: v.title.trim(), dependentId: v.personal ? null : taskDep.id, personal: v.personal, assigneeId: v.personal ? null : v.assigneeId ?? null }, {
      success: v.personal ? 'Added to your own list. Only you can see it.' : assignee ? `Task added. ${assignee.first} will be notified.` : 'Task added. Your care circle can see it needs an owner.',
    });
    if (res.ok) { setDraft(null); nav.backOr('tasks'); }
  }

  return (
    <Page title={editing ? 'Edit task' : 'Add a task'} subtitle={editing ? undefined : 'A few details keep everyone in sync.'} back>
      <form onSubmit={save} noValidate className="stack stack--lg">
        <ErrorSummary errors={errors} prefix="task" />
        <TextField id="task-title" label="Task title" placeholder="e.g. Prescription pickup" value={v.title} onChange={(e) => set({ title: e.target.value })} error={errors.title} autoComplete="off" />
        <TextField label="Description" multiline rows={2} placeholder="e.g. Collect Robert’s monthly refills" value={v.description} onChange={(e) => set({ description: e.target.value })} />
        {!editing ? (
          <SelectField label="This task is for" value={forValue} onChange={(e) => setFor(e.target.value)}
            options={[...snap.dependents.map((d) => ({ value: d.id, label: d.name })), { value: 'me', label: 'Just me (private)' }]} />
        ) : (
          <div className="field">
            <span className="label">For</span>
            <div className="static-row">{editing.personal ? <><Icon name="user" size={22} /><span>Just me (private)</span></> : <><Avatar person={taskDep} size={32} /><span>{taskDep.name}</span></>}</div>
          </div>
        )}
        {!editing && v.personal && <p className="banner"><Icon name="info" size={18} /><span>Only you can see this task. It won’t be shared or sent to your care circle. Good for things like a walk or your own groceries.</span></p>}
        <SelectField label="Category" options={[...categories, { value: '__new', label: '+ New category…' }]} value={v.category}
          onChange={(e) => { if (e.target.value === '__new') { setAdding(true); setTimeout(() => document.getElementById('task-newcat')?.focus(), 0); } else set({ category: e.target.value }); }} />
        {adding && (
          <div className="cover-card" role="group" aria-label="New category">
            <TextField id="task-newcat" label="New category name" hint="For example: Exercise, Self-care, Paperwork." maxLength={30} value={newCat} error={catError}
              onChange={(e) => { setNewCat(e.target.value); setCatError(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCategory(); } }} />
            <div className="btn-row">
              <Button onClick={addCategory} disabled={!newCat.trim()}>Add category</Button>
              <Button variant="secondary" onClick={() => { setAdding(false); setNewCat(''); setCatError(''); }}>Cancel</Button>
            </div>
          </div>
        )}
        <div className="row">
          <TextField id="task-date" label="Date" type="date" value={v.date} onChange={(e) => set({ date: e.target.value })} error={errors.date} />
          <TextField id="task-time" label="Time" type="time" value={v.time} onChange={(e) => set({ time: e.target.value })} error={errors.time} />
        </div>
        <Segmented legend="The time means" name="by" value={v.by} onChange={(x) => set({ by: x })} options={[{ value: true, label: 'Due by' }, { value: false, label: 'Starts at' }]} />

        {!editing && !v.personal && (
          <div className="field">
            <span className="label" id="assign-label">Assign to</span>
            <button type="button" className="select-like" aria-labelledby="assign-label assign-value" onClick={() => nav.go('availability', { mode: 'draft' })}>
              {assignee ? <Avatar person={assignee} size={32} /> : <Icon name="users" size={22} />}
              <span id="assign-value">{assignee ? `${assignee.first} · ${roleIn(dep, assignee.id)}` : 'Choose a caregiver'}</span>
              <Icon name="chevron-right" size={20} />
            </button>
            <p className="field__hint field__hint--after">You’ll see who’s free at this time. You can also leave it unassigned for now.</p>
          </div>
        )}

        <TextField label="Instructions" multiline rows={3} placeholder="Pharmacy, refills and pickup details…" value={v.instructions} onChange={(e) => set({ instructions: e.target.value })} />
        <SelectField label="Repeat" options={REPEATS} value={v.repeat} onChange={(e) => set({ repeat: e.target.value })} />
        <Button type="submit">{editing ? 'Save changes' : 'Save task'}</Button>
      </form>
    </Page>
  );
}
