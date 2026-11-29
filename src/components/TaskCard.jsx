import { CATEGORY_ICON, Icon, StatusBadge } from './ui';
import { ownerLine, statusOf, userById } from '../lib/selectors';
import { formatTime, relDay } from '../lib/time';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';

/** One task. The time is the first thing you see; `actions` adds quick buttons beneath. */
export default function TaskCard({ task, showDay = false, actions }) {
  const { snap } = useStore();
  const nav = useNav();
  const status = statusOf(task);
  const label = status === 'upcoming' && task.assigneeId ? `Assigned to ${userById(snap, task.assigneeId)?.first}` : undefined;
  return (
    <div className={`task-card task-card--${status}`}>
      <button type="button" className="task-card__btn" onClick={() => nav.go('task', { id: task.id })}>
        <span className="task-card__time">
          <strong>{formatTime(task.time)}</strong>
          <small>{task.by ? 'Due by' : 'Starts'}{showDay ? ` · ${relDay(task.date)}` : ''}</small>
          {task.dueTime && <small className="task-card__due">Due by {formatTime(task.dueTime)}</small>}
        </span>
        <span className="task-card__body">
          <span className="task-card__title">{task.title}</span>
          <span className="task-card__meta"><Icon name={CATEGORY_ICON[task.category] ?? 'list'} size={16} /> {task.category}{task.repeat !== 'Does not repeat' ? ` · ${task.repeat}` : ''}</span>
          <span className="task-card__foot">
            <span className={`owner ${!task.assigneeId && status !== 'completed' ? 'owner--none' : ''}`}>{ownerLine(snap, task)}</span>
            <StatusBadge status={status} label={label && status === 'upcoming' ? 'Upcoming' : undefined} />
          </span>
        </span>
        <Icon name="chevron-right" size={20} className="task-card__chev" />
      </button>
      {actions && <div className="task-card__actions">{actions}</div>}
    </div>
  );
}
