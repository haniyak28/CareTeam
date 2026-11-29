import { useState } from 'react';
import Page from '../components/Page';
import { Avatar, Button, FilterChips, Icon } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { caregiverById, currentDependent } from '../lib/selectors';
import { clockLabel, headerDate, relDay } from '../lib/time';

export default function Updates() {
  const { state } = useStore();
  const nav = useNav();
  const dep = currentDependent(state);
  const [filter, setFilter] = useState('activity');
  const mine = state.updates.filter((u) => u.dependentId === dep.id);
  const shown = (filter === 'important' ? mine.filter((u) => u.important) : mine).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  const groups = [...new Set(shown.map((u) => u.date))];

  return (
    <Page title="Care updates" subtitle={`${dep.first}’s care · Shared with your circle`}>
      <FilterChips
        label="Filter updates" value={filter} onChange={setFilter}
        options={[{ value: 'activity', label: 'Activity' }, { value: 'important', label: 'Important', count: mine.filter((u) => u.important).length }]}
      />
      <div aria-live="polite">
        {groups.length === 0 && <div className="empty"><p>{filter === 'important' ? 'No important updates right now.' : 'No updates yet.'}</p></div>}
        {groups.map((date) => (
          <section key={date} className="section" aria-label={relDay(date)}>
            <h2 className="eyebrow">{relDay(date) === 'Today' ? `Today, ${headerDate(date).split(', ')[1].replace(/ \d{4}$/, '')}` : headerDate(date)}</h2>
            <ul className="feed">
              {shown.filter((u) => u.date === date).map((u) => {
                const author = caregiverById(state, u.authorId);
                return (
                  <li key={u.id} className={`feed__item ${u.important ? 'feed__item--important' : ''}`}>
                    <Avatar person={author} size={40} />
                    <div className="feed__main">
                      <p className="feed__meta"><strong>{author?.first}</strong> · {clockLabel(u.date, u.at)}
                        {u.important && <span className="badge badge--important"><Icon name="star" size={14} />Important</span>}
                      </p>
                      <p className="feed__title">{u.title}</p>
                      {u.body && <p className="feed__body">{u.body}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <div className="sticky-action"><Button icon="plus" onClick={() => nav.go('shareUpdate')}>Share an update</Button></div>
    </Page>
  );
}
