import { useState } from 'react';
import Page from '../components/Page';
import TaskCard from '../components/TaskCard';
import { Button, FilterChips, Segmented } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { byDateTime, statusOf, tasksWithMine } from '../lib/selectors';
import { relDay } from '../lib/time';

const LABELS = { all: 'All', mine: 'My tasks', personal: 'Just me', unassigned: 'Needs an owner', overdue: 'Overdue' };
const EMPTY = {
  all: 'No tasks here. Add the first one to get started.',
  mine: 'You have no tasks right now.',
  personal: 'No personal tasks yet. Use “Add a task” and choose “Just me”.',
  unassigned: 'Every task has an owner. Nice work!',
  overdue: 'Nothing is overdue.',
};

export default function Tasks() {
  const { snap, me, dependent: dep, newTask } = useStore();
  const nav = useNav();
  const [tab, setTab] = useState('todo');
  const [filter, setFilter] = useState('all');
  const all = tasksWithMine(snap, dep.id).sort(byDateTime);
  const todo = all.filter((t) => statusOf(t) !== 'completed');
  const done = all.filter((t) => statusOf(t) === 'completed').sort((a, b) => (b.completedOn + String(b.completedAt).padStart(4, '0')).localeCompare(a.completedOn + String(a.completedAt).padStart(4, '0')));

  const tests = {
    all: () => true,
    mine: (t) => t.assigneeId === me.id,
    personal: (t) => t.personal,
    unassigned: (t) => ['unassigned', 'cover'].includes(statusOf(t)),
    overdue: (t) => statusOf(t) === 'overdue',
  };
  const list = tab === 'todo' ? todo.filter(tests[filter]) : done;
  const dates = [...new Set(list.map((t) => (tab === 'todo' ? t.date : t.completedOn)))];

  return (
    <Page title="Care tasks" subtitle={`${dep.first}’s care · ${todo.length} to do · ${done.length} done`}>
      <Segmented legend="Show" hideLegend name="tasktab" value={tab} onChange={setTab}
        options={[{ value: 'todo', label: `To do (${todo.length})` }, { value: 'done', label: `Done (${done.length})` }]} />
      {tab === 'todo' && (
        <FilterChips label="Filter tasks" value={filter} onChange={setFilter}
          options={Object.keys(LABELS).map((value) => ({ value, label: LABELS[value], count: todo.filter(tests[value]).length }))} />
      )}
      <div aria-live="polite" className="list">
        {!list.length && <div className="empty"><p>{tab === 'todo' ? EMPTY[filter] : 'Nothing has been completed yet.'}</p></div>}
        {dates.map((d) => (
          <section key={d} className="section" aria-label={`${tab === 'done' ? 'Completed ' : ''}${relDay(d)}`}>
            <h2 className="eyebrow">{tab === 'done' ? `Completed ${relDay(d)}` : relDay(d)}</h2>
            {list.filter((t) => (tab === 'todo' ? t.date : t.completedOn) === d).map((t) => <TaskCard key={t.id} task={t} />)}
          </section>
        ))}
      </div>
      <div className="sticky-action"><Button icon="plus" onClick={() => { newTask(); nav.go('addTask'); }}>Add a task</Button></div>
    </Page>
  );
}
