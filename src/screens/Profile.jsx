import Page from '../components/Page';
import { Avatar, Button, Icon, Segmented } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { availabilityLabel, currentDependent, currentUser } from '../lib/selectors';

export default function Profile() {
  const { state, dispatch, textSize, setTextSize } = useStore();
  const nav = useNav();
  const dep = currentDependent(state);
  const user = currentUser(state);

  return (
    <Page title="Dependent profile" back={false}>
      <section className="profile-hero" aria-label={`${dep.name}, ${dep.short}, age ${dep.age}`}>
        <Avatar person={dep} size={72} />
        <div>
          <p className="profile-hero__name">{dep.name}</p>
          <p className="muted">{dep.short} · Age {dep.age}</p>
          <button type="button" className="link" onClick={() => nav.go('dependents', { from: 'profile' })}>Switch dependent <Icon name="chevron-down" size={16} /></button>
        </div>
      </section>

      <section className="info-card" aria-labelledby="contacts-h">
        <h2 id="contacts-h">Important contacts</h2>
        <ul className="plain">
          {dep.contacts.map((c) => (
            <li key={c.name} className="contact">
              <span><strong>{c.name}</strong> · {c.role}</span>
              <a className="call" href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} aria-label={`Call ${c.name}, ${c.role}, ${c.phone}`}><Icon name="phone" size={18} /> {c.phone}</a>
            </li>
          ))}
        </ul>
      </section>
      <section className="info-card" aria-labelledby="meds-h">
        <h2 id="meds-h">Medications</h2>
        <ul className="plain">{dep.medications.map((m) => (<li key={m}>{m}</li>))}</ul>
      </section>
      <section className="info-card" aria-labelledby="appt-h">
        <h2 id="appt-h">Next appointment</h2>
        <p>{dep.nextAppointment}</p>
      </section>
      <section className="info-card" aria-labelledby="care-h">
        <h2 id="care-h">Care instructions</h2>
        <p>{dep.instructions}</p>
      </section>

      <section className="section" aria-labelledby="acct-h">
        <h2 id="acct-h">Your account</h2>
        <div className="info-card">
          <div className="info-row"><Avatar person={user} size={40} /><div><span className="info-row__label">Signed in as</span><span>{user.name} · {user.role}</span></div></div>
          <div className="info-row"><span className="info-row__icon"><Icon name="clock" size={20} /></span><div><span className="info-row__label">My availability</span><span>{availabilityLabel(state.availability[user.id])}</span></div></div>
        </div>
        <Button variant="secondary" icon="clock" onClick={() => nav.go('myAvailability')}>Edit my availability</Button>
      </section>

      <section className="section" aria-labelledby="disp-h">
        <h2 id="disp-h">Display</h2>
        <Segmented legend="Text size" name="textsize" value={textSize} onChange={setTextSize} options={[{ value: 'normal', label: 'Standard' }, { value: 'large', label: 'Large' }, { value: 'xlarge', label: 'Extra large' }]} />
      </section>

      <section className="section" aria-labelledby="demo-h">
        <h2 id="demo-h">Prototype tools</h2>
        <p className="muted">See the app from another caregiver’s point of view, for example to receive an assignment.</p>
        <Segmented
          legend="View the app as" name="user" value={user.id}
          onChange={(id) => dispatch({ type: 'SIGN_IN', userId: id })}
          options={state.caregivers.map((c) => ({ value: c.id, label: c.first }))}
        />
        <div className="stack">
          <Button variant="secondary" icon="swap" onClick={() => dispatch({ type: 'RESET' })}>Reset demo data</Button>
          <Button variant="secondary" icon="logout" onClick={() => { dispatch({ type: 'SIGN_OUT' }); nav.reset('welcome'); }}>Sign out</Button>
        </div>
      </section>
    </Page>
  );
}
