import { Avatar, Button, Icon } from '../components/ui';
import { useNav } from '../state/nav';
import { useStore } from '../state/store';

export default function Welcome() {
  const nav = useNav();
  const { state } = useStore();
  return (
    <div className="welcome">
      <section className="welcome__hero">
        <div className="logo" aria-hidden="true"><Icon name="heart" size={34} strokeWidth={2.2} /></div>
        <h1 id="page-title" tabIndex={-1} data-page-title>CareTeam</h1>
        <p className="welcome__tagline">Coordinated caregiving, together.</p>
        <p className="welcome__sub">One shared place for the people who care, and the people you love.</p>
        <ul className="avatar-stack" aria-label="Sarah, Ahmed and Emily are on the care team">
          {state.caregivers.slice(0, 3).map((c) => (<li key={c.id}><Avatar person={c} size={52} /></li>))}
        </ul>
      </section>
      <section className="welcome__actions" aria-labelledby="welcome-h2">
        <h2 id="welcome-h2">Care is better, together.</h2>
        <p>Keep tasks, schedules and updates in sync with your care circle.</p>
        <Button onClick={() => nav.go('signin')}>Sign in</Button>
        <Button variant="secondary" onClick={() => nav.go('signup')}>Create account</Button>
        <p className="legal">By continuing, you agree to our Terms &amp; Privacy.</p>
      </section>
    </div>
  );
}
