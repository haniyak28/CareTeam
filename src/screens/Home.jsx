import Page from '../components/Page';
import TaskCard from '../components/TaskCard';
import DependentSwitcher from '../components/DependentSwitcher';
import { Avatar, Button, Icon } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { byDateTime, currentDependent, currentUser, displayStatus, tasksForDependent, todayScope } from '../lib/selectors';
import { clockLabel, greeting, headerDate, TODAY } from '../lib/time';

export default function Home() {
  const { state, dispatch } = useStore();
  const nav = useNav();
  const user = currentUser(state);
  const dep = currentDependent(state);
  const all = tasksForDependent(state);

  const scope = todayScope(all);
  const done = scope.filter((t) => t.status === 'completed').length;
  const remaining = scope.length - done;
  const needOwner = scope.filter((t) => displayStatus(t) === 'unassigned').length;
  const pct = scope.length ? Math.round((done / scope.length) * 100) : 0;
  const headline = !scope.length ? 'Nothing planned today' : done === scope.length ? 'All done for today. Great teamwork!' : pct >= 50 ? 'Looking good, team' : 'A little teamwork goes a long way';

  const notices = state.notices.filter((n) => n.userId === user.id && all.some((t) => t.id === n.taskId));
  const attention = all.filter((t) => ['unassigned', 'overdue'].includes(displayStatus(t))).sort(byDateTime);
  const upNext = all
    .filter((t) => !['completed', 'overdue', 'unassigned'].includes(displayStatus(t)) && t.date >= TODAY)
    .sort(byDateTime)
    .slice(0, 3);
  const latest = state.updates.filter((u) => u.dependentId === dep.id).sort((a, b) => (b.date + String(b.at).padStart(5, '0')).localeCompare(a.date + String(a.at).padStart(5, '0')))[0];
  const nothingNeeded = !notices.length && !attention.length;

  return (
    <Page
      title={`${greeting()}, ${user.first}`}
      eyebrow={headerDate(TODAY)}
      action={
        <button type="button" className="avatar-btn" onClick={() => nav.reset('profile')} aria-label="Your profile">
          <Avatar person={user} size={44} />
        </button>
      }
    >
      <DependentSwitcher />

      <section className="progress-card" aria-labelledby="progress-h">
        <h2 id="progress-h">{headline}</h2>
        <p className="progress-card__count">{done} of {scope.length} {scope.length === 1 ? 'task' : 'tasks'} completed today</p>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={scope.length} aria-valuenow={done} aria-label="Tasks completed today" aria-valuetext={`${done} of ${scope.length} ${scope.length === 1 ? 'task' : 'tasks'} completed`}>
          <div className="progress__bar" style={{ width: `${pct}%` }} />
        </div>
        {scope.length > 0 && done < scope.length && (
          <p className="progress-card__sub">
            {remaining} remaining{needOwner > 0 && <> · <strong>{needOwner} {needOwner === 1 ? 'needs' : 'need'} an owner</strong></>}
          </p>
        )}
      </section>

      <section aria-labelledby="attn-h" className="section">
        <div className="section__head">
          <h2 id="attn-h">Needs attention</h2>
          <button type="button" className="link" onClick={() => nav.reset('tasks')}>View all tasks</button>
        </div>
        {notices.map((n) => {
          const task = all.find((t) => t.id === n.taskId);
          return (
            <div className="notice" key={n.id}>
              <Icon name="bell" size={22} />
              <div>
                <p className="notice__title">{n.text}</p>
                <p className="notice__sub">{task.title}</p>
                <button
                  type="button" className="link"
                  onClick={() => { dispatch({ type: 'DISMISS_NOTICE', taskId: task.id, userId: user.id }); nav.go('task', { id: task.id }); }}
                >
                  Review instructions <Icon name="chevron-right" size={16} />
                </button>
              </div>
            </div>
          );
        })}
        {attention.slice(0, 3).map((t) => (<TaskCard key={t.id} task={t} />))}
        {nothingNeeded && (
          <div className="empty empty--ok">
            <Icon name="check" size={22} strokeWidth={3} />
            <div><p className="empty__title">You’re good for now</p><p>Nothing needs your attention right now.</p></div>
          </div>
        )}
      </section>

      <section aria-labelledby="next-h" className="section">
        <div className="section__head">
          <h2 id="next-h">Up next</h2>
          <button type="button" className="link" onClick={() => nav.reset('calendar')}>Calendar</button>
        </div>
        {upNext.length ? upNext.map((t) => <TaskCard key={t.id} task={t} />) : <p className="muted">No upcoming tasks. Add one below.</p>}
        {latest && (
          <p className="latest">
            {state.caregivers.find((c) => c.id === latest.authorId)?.first} {latest.kind === 'completed' ? 'completed a task' : latest.kind === 'assigned' ? 'assigned a task' : latest.kind === 'added' ? 'added a task' : 'shared an update'} · {clockLabel(latest.date, latest.at)}
          </p>
        )}
      </section>

      <div className="sticky-action">
        <Button icon="plus" onClick={() => nav.go('addTask')}>Add a task</Button>
      </div>
    </Page>
  );
}
