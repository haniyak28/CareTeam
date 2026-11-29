import { Icon } from './ui';
import { useNav } from '../state/nav';
import { useStore } from '../state/store';

export default function TabBar() {
  const nav = useNav();
  const { dependent } = useStore();
  const items = [
    { name: 'home', label: 'Home', icon: 'home' },
    { name: 'calendar', label: 'Calendar', icon: 'calendar' },
    { name: 'tasks', label: 'Tasks', icon: 'list' },
    { name: 'updates', label: 'Updates', icon: 'chat' },
    { name: 'profile', label: dependent ? `${dependent.first}’s profile` : 'Dependent profile', icon: 'user' },
  ];
  return (
    <nav className="tabbar" aria-label="Main">
      <ul>
        {items.map((it) => {
          const current = nav.screen === it.name;
          return (
            <li key={it.name}>
              <button type="button" className="tabbar__btn" aria-current={current ? 'page' : undefined} onClick={() => !current && nav.reset(it.name)}>
                <span className="tabbar__icon"><Icon name={it.icon} size={22} /></span>
                <span className="tabbar__label">{it.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
