import { Avatar, Button, Icon } from '../components/ui';
import Page from '../components/Page';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';

export default function Dependents() {
  const { snap, dependent, setDependentId } = useStore();
  const nav = useNav();
  return (
    <Page title="Care spaces" subtitle="Keep each person’s care in its own space." back>
      <fieldset className="radio-cards">
        <legend className="sr-only">Choose who you are caring for</legend>
        {snap.dependents.map((d) => (
          <label key={d.id} className={`radio-card ${dependent.id === d.id ? 'is-selected' : ''}`}>
            <input type="radio" name="dependent" checked={dependent.id === d.id} onChange={() => setDependentId(d.id)} />
            <Avatar person={d} size={48} />
            <span className="radio-card__text">
              <span className="radio-card__name">{d.name}</span>
              <span className="radio-card__sub">{d.relation}{d.age != null ? ` · ${d.age} years old` : ''} · Care circle of {d.members.length}</span>
              {dependent.id === d.id && <span className="badge badge--selected"><Icon name="check" size={14} strokeWidth={3} />Currently selected</span>}
            </span>
          </label>
        ))}
      </fieldset>
      <p className="muted">Tasks, calendar and updates are separate for each person.</p>
      <div className="stack">
        <Button onClick={() => nav.backOr('home')}>Continue with {dependent.first}</Button>
        <Button variant="secondary" icon="plus" onClick={() => nav.go('createSpace')}>Create a care space</Button>
        <Button variant="secondary" icon="users" onClick={() => nav.go('joinSpace')}>Join with an invite code</Button>
      </div>
    </Page>
  );
}
