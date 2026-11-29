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
  const [local, setLocal] = useState(() => (editing ? { personal: editing.personal, title: editing.title, description: editing.description, category: editing.category, date: editing.date, time: editing.time, by: editing.by, dueTime: editing.dueTime ?? null, timing: editing.dueTime ? 'both' : editing.by ? 'due' : 'start', instructions: editing.instructions, repeat: editing.repeat } : null));
  const [errors, setErrors] = useState({});
  const [adding, setAdding] = useState(false);
  const [newCat, setNewCat] = useState('');
  const [catError, setCatError] = useState('');
  const v = editing ? local : draft ?? blankDraft();
  const set = (patch) => {
    setErrors((e) => (Object.keys(e).length ? {} : e)); // stale errors go away as soon as the person edits
    return editing ? setLocal((x) => ({ ...x, ...patch })) : setDraft(patch);
  };
  const taskDep = editing ? depById(snap, editing.dependentId) : depById(snap, v.dependentId) ?? dep;
  const assignee = !editing && v.assigneeId ? userById(snap, v.assigneeId) : null;
  const forValue = v.personal ? 'me' : taskDep?.id;
  // Switching who the task is for happens right here, so nothing is lost and no extra screen is needed.
  const setFor = (id) => set(id === 'me' ? { personal: true, dependentId: null, assigneeId: null } : { personal: false, dependentId: id, assigneeId: null });

  // Timing: "Starts at", "Due by", or both. Kept as (time, by, dueTime) so every screen reads it the same way.
  const addHour = (hhmm) => { const m = Math.min(Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)) + 60, 23 * 60 + 59); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const setTiming = (t) => set(t === 'both' ? { timing: t, by: false, dueTime: v.dueTime ?? addHour(v.time || '10:00') } : { timing: t, by: t === 'due', dueTime: null });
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
    if (!v.time) next.time = v.timing === 'due' ? 'Choose when it is due.' : 'Choose a start time.';
    if (v.timing === 'both') {
      if (!v.dueTime) next.due = 'Choose when it is due.';
      else if (v.time && v.dueTime <= v.time) next.due = 'The due time must be after the start time.';
    }
    setErrors(next);
    if (Object.keys(next).length) return focusField('task', next);
    if (editing) {
      const { timing, ...fields } = v;
      const res = await run('updateTask', { id: editing.id, ...fields, title: v.title.trim() }, { success: 'Task updated.' });
      if (res.ok) nav.back();
      return;
    }
    const { timing, ...fields } = v;
    const res = await run('addTask', { ...fields, title: v.title.trim(), dependentId: v.personal ? null : taskDep.id, personal: v.personal, assigneeId: v.personal ? null : v.assigneeId ?? null }, {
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
        <TextField id="task-date" label="Date" type="date" value={v.date} onChange={(e) => set({ date: e.target.value })} error={errors.date} />
        <Segmented legend="Time" name="timing" value={v.timing} onChange={setTiming}
          options={[{ value: 'start', label: 'Starts at' }, { value: 'due', label: 'Due by' }, { value: 'both', label: 'Both' }]} />
        {v.timing !== 'both' && <TextField id="task-time" label={v.timing === 'due' ? 'Due time' : 'Start time'} type="time" value={v.time} onChange={(e) => set({ time: e.target.value })} error={errors.time} />}
        {v.timing === 'both' && (
          <div className="row">
            <TextField id="task-time" label="Start time" type="time" value={v.time} onChange={(e) => set({ time: e.target.value })} error={errors.time} />
            <TextField id="task-due" label="Due time" type="time" value={v.dueTime ?? ''} onChange={(e) => set({ dueTime: e.target.value })} error={errors.due} />
          </div>
        )}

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
