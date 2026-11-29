import Page from '../components/Page';
import { Button, Icon } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { stampLabel } from '../lib/time';

export default function Notifications() {
  const { snap, run } = useStore();
  const nav = useNav();
  const list = snap.notifications;
  const unread = list.filter((n) => !n.read);

  async function open(n) {
    if (!n.read) await run('markNotificationsRead', { ids: [n.id] });
    if (n.taskId && snap.tasks.some((t) => t.id === n.taskId)) nav.go('task', { id: n.taskId });
  }

  return (
    <Page title="Notifications" subtitle={unread.length ? `${unread.length} unread` : 'You’re all caught up'} back>
      {unread.length > 0 && <Button variant="secondary" icon="check" onClick={() => run('markNotificationsRead', {}, { success: 'All notifications marked as read.' })}>Mark all as read</Button>}
      {!list.length && <div className="empty"><p>No notifications yet. You’ll see assignments, cover requests and completed tasks here.</p></div>}
      <ul className="plain stack">
        {list.map((n) => (
          <li key={n.id}>
            <button type="button" className={`notif ${n.read ? '' : 'notif--unread'}`} onClick={() => open(n)}>
              <Icon name="bell" size={20} />
              <span>
                <span className="notif__text">{!n.read && <strong className="sr-only">Unread. </strong>}{n.text}</span>
                <br /><span className="notif__time">{stampLabel(n.date, n.at)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Page>
  );
}
