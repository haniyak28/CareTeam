import Page from '../components/Page';
import TaskCard from '../components/TaskCard';
import DependentSwitcher from '../components/DependentSwitcher';
import { Avatar, Button, Icon } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { byDateTime, personalTasks, statusOf, tasksOf, todayScope, userById } from '../lib/selectors';
import { greeting, headerDate, now, stampLabel } from '../lib/time';

const VERB = { completed: 'completed a task', assigned: 'assigned a task', added: 'added a task', cover: 'asked for cover', comment: 'commented on a task' };

export default function Home() {
  const { snap, me, dependent: dep, run, newTask } = useStore();
  const nav = useNav();
  const all = tasksOf(snap, dep.id);
  const today = now().date;

  const scope = todayScope(all);
  const done = scope.filter((t) => statusOf(t) === 'completed').length;
  const needOwner = scope.filter((t) => ['unassigned', 'cover'].includes(statusOf(t))).length;
  const pct = scope.length ? Math.round((done / scope.length) * 100) : 0;
  const headline = !scope.length ? 'Nothing planned today' : done === scope.length ? 'All done for today. Great teamwork!' : pct >= 50 ? 'Looking good, team' : 'A little teamwork goes a long way';

  // "Your tasks": what is on my plate today, for this dependent plus anything personal.
  const mineScope = [...todayScope(all.filter((t) => t.assigneeId === me.id)), ...todayScope(personalTasks(snap))];
  const myPersonal = mineScope.filter((t) => t.personal);
  const mineDone = mineScope.filter((t) => statusOf(t) === 'completed').length;
  const unread = snap.notifications.filter((n) => !n.read);
  const myNotices = unread.filter((n) => n.dependentId === dep.id && n.taskId && all.some((t) => t.id === n.taskId)).slice(0, 2);
  const attention = all.filter((t) => ['unassigned', 'overdue', 'cover'].includes(statusOf(t))).sort(byDateTime);
  const upNext = all.filter((t) => !['completed', 'overdue', 'unassigned', 'cover'].includes(statusOf(t)) && t.date >= today).sort(byDateTime).slice(0, 3);
  const latest = snap.updates.find((u) => u.dependentId === dep.id);
  const mineOnly = personalTasks(snap).filter((t) => statusOf(t) !== 'completed' && t.date <= today).sort(byDateTime);
  const nothingNeeded = !myNotices.length && !attention.length;

  const quick = (t) => {
    const st = statusOf(t);
    if (st === 'unassigned') return <Button variant="secondary" onClick={() => run('claimTask', { id: t.id }, { success: `You’re on it: ${t.title}.` })}>Take this task</Button>;
    if (st === 'cover' && t.coverRequest.by !== me.id) return <Button variant="secondary" onClick={() => run('claimTask', { id: t.id }, { success: `Thank you. You’ll cover ${t.title}.` })}>I can cover</Button>;
    return null;
  };

  return (
    <Page
      title={`${greeting()}, ${me.first}`}
      eyebrow={headerDate(today)}
      action={
        <div className="header-actions">
          <button type="button" className="bell-btn" onClick={() => nav.go('notifications')} aria-label={unread.length ? `Notifications, ${unread.length} unread` : 'Notifications'}>
            <Icon name="bell" size={22} />
            {unread.length > 0 && <span className="unread-dot" aria-hidden="true">{unread.length > 9 ? '9+' : unread.length}</span>}
          </button>
          <button type="button" className="avatar-btn" onClick={() => nav.go('me')} aria-label="Your profile and settings"><Avatar person={me} size={44} /></button>
        </div>
      }
    >
      <DependentSwitcher />

      <section className="progress-card" aria-labelledby="progress-h">
        <h2 id="progress-h">{headline}</h2>
        <ProgressRow id="team" label={`${dep.first}’s team`} done={done} total={scope.length} noun="tasks completed today" />
        {scope.length > 0 && done < scope.length && (
          <p className="progress-card__sub">{scope.length - done} remaining{needOwner > 0 && <> · <strong>{needOwner} {needOwner === 1 ? 'needs' : 'need'} an owner</strong></>}</p>
        )}
        <ProgressRow id="mine" label="Your tasks" done={mineDone} total={mineScope.length} noun="of your tasks completed today"
          note={mineScope.length === 0 ? 'Nothing assigned to you today.' : myPersonal.length ? `${mineScope.length - myPersonal.length} for ${dep.first} · ${myPersonal.length} just for you` : `All for ${dep.first}`} />
      </section>

      <section aria-labelledby="attn-h" className="section">
        <div className="section__head">
          <h2 id="attn-h">Needs attention</h2>
          <button type="button" className="link" onClick={() => nav.reset('tasks')}>View all tasks</button>
        </div>
        {myNotices.map((n) => (
          <div className="notice" key={n.id}>
            <Icon name="bell" size={22} />
            <div>
              <p className="notice__title">{n.text}</p>
              <button type="button" className="link" onClick={() => nav.go('task', { id: n.taskId })}>Review task <Icon name="chevron-right" size={16} /></button>
            </div>
          </div>
        ))}
        {attention.slice(0, 3).map((t) => (<TaskCard key={t.id} task={t} showDay actions={quick(t)} />))}
        {nothingNeeded && (
          <div className="empty empty--ok">
            <Icon name="check" size={22} strokeWidth={3} />
            <div><p className="empty__title">You’re good for now</p><p>Nothing needs your attention right now.</p></div>
          </div>
        )}
      </section>

      {mineOnly.length > 0 && (
        <section aria-labelledby="mine-h" className="section">
          <div className="section__head"><h2 id="mine-h">Just for you</h2><button type="button" className="link" onClick={() => nav.reset('tasks')}>All tasks</button></div>
          {mineOnly.slice(0, 3).map((t) => <TaskCard key={t.id} task={t} showDay />)}
        </section>
      )}

      <section aria-labelledby="next-h" className="section">
        <div className="section__head">
          <h2 id="next-h">Up next</h2>
          <button type="button" className="link" onClick={() => nav.reset('calendar')}>Calendar</button>
        </div>
        {upNext.length ? upNext.map((t) => <TaskCard key={t.id} task={t} showDay />) : <p className="muted">No upcoming tasks. Add one below.</p>}
        {latest && (
          <p className="latest">
            {userById(snap, latest.authorId)?.first} {VERB[latest.kind] ?? 'shared an update'} · {stampLabel(latest.date, latest.at)}
          </p>
        )}
      </section>

      <div className="sticky-action">
        <Button icon="plus" onClick={() => { newTask(); nav.go('addTask'); }}>Add a task</Button>
      </div>
    </Page>
  );
}

function ProgressRow({ id, label, done, total, noun, note }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="progress-row">
      <div className="progress-row__head">
        <span className="progress-card__count" id={`${id}-label`}>{label}</span>
        <span className="progress-card__count">{done} of {total}</span>
      </div>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-labelledby={`${id}-label`}
        aria-valuetext={`${done} of ${total} ${noun}`}>
        <div className="progress__bar" style={{ width: `${pct}%` }} />
      </div>
      {note && <p className="progress-card__sub">{note}</p>}
    </div>
  );
}
