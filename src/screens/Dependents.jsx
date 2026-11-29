import Page from '../components/Page';
import { Avatar, Button, Icon } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';

export default function Dependents() {
  const { state, dispatch } = useStore();
  const nav = useNav();
  const fromProfile = nav.params.from === 'profile';
  const selected = state.dependentId;
  return (
    <Page title="Your dependents" subtitle="Keep each person’s care in its own space." back>
      <fieldset className="radio-cards">
        <legend className="sr-only">Choose who you are caring for</legend>
        {state.dependents.map((d) => (
          <label key={d.id} className={`radio-card ${selected === d.id ? 'is-selected' : ''}`}>
            <input type="radio" name="dependent" checked={selected === d.id} onChange={() => dispatch({ type: 'SET_DEPENDENT', id: d.id })} />
            <Avatar person={d} size={48} />
            <span className="radio-card__text">
              <span className="radio-card__name">{d.name}</span>
              <span className="radio-card__sub">{d.id === 'robert' ? `${d.short} · Care circle of ${d.circle.length}` : `${d.short} · ${d.age} years old`}</span>
              <span className="radio-card__sub">{d.id === 'robert' ? 'Tasks, calendar and updates for Robert' : 'Separate tasks, calendar and care information'}</span>
              {selected === d.id && <span className="badge badge--selected"><Icon name="check" size={14} strokeWidth={3} />Currently selected</span>}
            </span>
          </label>
        ))}
      </fieldset>
      <p className="muted">Care details stay separate for each person. Choose a profile to see their care information.</p>
      <div className="stack">
        <Button onClick={() => nav.reset('home')}>Continue with {state.dependents.find((d) => d.id === selected).first}</Button>
        <Button variant="secondary" onClick={() => nav.back()}>{fromProfile ? 'Back to profile' : 'Back'}</Button>
      </div>
    </Page>
  );
}
