import { useState } from 'react';
import Page from '../components/Page';
import TaskCard from '../components/TaskCard';
import { Button, FilterChips } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { byDateTime, currentDependent, currentUser, displayStatus, tasksForDependent } from '../lib/selectors';

const EMPTY = {
  all: 'No tasks yet. Add the first one to get started.',
  mine: 'You have no tasks right now.',
  unassigned: 'Every task has an owner. Nice work!',
  completed: 'Nothing has been completed yet.',
  overdue: 'Nothing is overdue.',
};

export default function Tasks() {
  const { state } = useStore();
  const nav = useNav();
  const user = currentUser(state);
  const dep = currentDependent(state);
  const [filter, setFilter] = useState('all');
  const all = tasksForDependent(state).sort(byDateTime);
  const tests = {
    all: () => true,
    mine: (t) => t.assigneeId === user.id,
    unassigned: (t) => displayStatus(t) === 'unassigned',
    completed: (t) => t.status === 'completed',
    overdue: (t) => displayStatus(t) === 'overdue',
  };
  const labels = { all: 'All', mine: 'My tasks', unassigned: 'Unassigned', completed: 'Completed', overdue: 'Overdue' };
  const options = Object.keys(labels).map((value) => ({ value, label: labels[value], count: all.filter(tests[value]).length }));
  const list = all.filter(tests[filter]);

  return (
    <Page title="Care tasks" subtitle={`${dep.first}’s care · ${all.length} ${all.length === 1 ? 'responsibility' : 'responsibilities'}`}>
      <FilterChips label="Filter tasks" options={options} value={filter} onChange={setFilter} />
      <section aria-label={`${labels[filter]} tasks`} className="list" aria-live="polite">
        {list.length ? list.map((t) => <TaskCard key={t.id} task={t} />) : <div className="empty"><p>{EMPTY[filter]}</p></div>}
      </section>
      <div className="sticky-action"><Button icon="plus" onClick={() => nav.go('addTask')}>Add a task</Button></div>
    </Page>
  );
}
