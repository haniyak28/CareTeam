import { Avatar, Icon } from './ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';

export default function DependentSwitcher() {
  const { dependent: dep } = useStore();
  const nav = useNav();
  return (
    <button type="button" className="dep-switch" onClick={() => nav.go('dependents', { from: 'home' })} aria-label={`Caring for ${dep.name}. Change person.`}>
      <Avatar person={dep} size={44} />
      <span className="dep-switch__text">
        <span className="dep-switch__name">{dep.name}</span>
        <span className="dep-switch__sub">Your {dep.relation.toLowerCase()} · Care circle of {dep.members.length}</span>
      </span>
      <Icon name="chevron-down" size={20} />
    </button>
  );
}
