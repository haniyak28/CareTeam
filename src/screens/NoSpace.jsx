import { Button, Icon } from '../components/ui';
import { useNav } from '../state/nav';
import { useStore } from '../state/store';

export default function NoSpace() {
  const nav = useNav();
  const { me } = useStore();
  return (
    <div className="auth">
      <div className="empty-hero">
        <div className="logo" aria-hidden="true"><Icon name="users" size={32} /></div>
        <h1 id="page-title" tabIndex={-1} data-page-title>Welcome, {me.first}</h1>
        <p>You’re not in a care circle yet. Start a space for someone you care for, or join one with an invite code from a family member.</p>
      </div>
      <div className="stack">
        <Button onClick={() => nav.go('createSpace')}>Create a care space</Button>
        <Button variant="secondary" onClick={() => nav.go('joinSpace')}>Join with an invite code</Button>
        <Button variant="ghost" onClick={() => nav.go('me')}>Your profile &amp; sign out</Button>
      </div>
    </div>
  );
}
