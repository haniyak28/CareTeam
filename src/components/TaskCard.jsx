import { CATEGORY_ICON, Icon, StatusBadge } from './ui';
import { displayStatus, dueLabel, ownerLine } from '../lib/selectors';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';

export default function TaskCard({ task, showDue = true, compact = false }) {
  const { state } = useStore();
  const nav = useNav();
  const status = displayStatus(task);
  return (
    <button type="button" className={`task-card task-card--${status}`} onClick={() => nav.go('task', { id: task.id })}>
      <span className="task-card__icon"><Icon name={CATEGORY_ICON[task.category] ?? 'list'} size={20} /></span>
      <span className="task-card__main">
        <span className="task-card__title">{task.title}</span>
        {showDue && <span className="task-card__meta">{dueLabel(task)} · {task.category}</span>}
        {!compact && (
          <span className="task-card__foot">
            <span className={status === 'unassigned' ? 'owner owner--none' : 'owner'}>{ownerLine(state, task)}</span>
            <StatusBadge status={status} />
          </span>
        )}
        {compact && <StatusBadge status={status} />}
      </span>
      <Icon name="chevron-right" size={20} className="task-card__chev" />
    </button>
  );
}
