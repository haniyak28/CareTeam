import { Avatar, Icon } from './ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { currentDependent } from '../lib/selectors';

export default function DependentSwitcher() {
  const { state } = useStore();
  const nav = useNav();
  const dep = currentDependent(state);
  return (
    <button type="button" className="dep-switch" onClick={() => nav.go('dependents')} aria-label={`Caring for ${dep.name}. Change person.`}>
      <Avatar person={dep} size={44} />
      <span className="dep-switch__text">
        <span className="dep-switch__name">{dep.name}</span>
        <span className="dep-switch__sub">{dep.relation} · Care circle of {dep.circle.length}</span>
      </span>
      <Icon name="chevron-down" size={20} />
    </button>
  );
}
