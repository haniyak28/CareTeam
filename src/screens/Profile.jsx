import { useState } from 'react';
import Page from '../components/Page';
import { Avatar, Button, Icon } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { circleOf } from '../lib/selectors';

export default function Profile() {
  const { snap, me, dependent: dep, say } = useStore();
  const nav = useNav();
  const [copied, setCopied] = useState(false);
  const members = circleOf(snap, dep);

  async function copy() {
    try { await navigator.clipboard.writeText(dep.inviteCode); setCopied(true); say('Invite code copied.'); } catch { say(`Your invite code is ${dep.inviteCode}.`); }
  }

  return (
    <Page title={`${dep.first}’s profile`} action={<Button variant="small" icon="edit" onClick={() => nav.go('editDependent')} aria-label={`Edit ${dep.first}’s profile`}>Edit</Button>}>
      <section className="profile-hero" aria-label={`${dep.name}, ${dep.relation}${dep.age != null ? `, age ${dep.age}` : ''}`}>
        <Avatar person={dep} size={72} />
        <div>
          <p className="profile-hero__name">{dep.name}</p>
          <p className="muted">Your {dep.relation.toLowerCase()}{dep.age != null ? ` · Age ${dep.age}` : ''}</p>
          <button type="button" className="link" onClick={() => nav.go('dependents', { from: 'profile' })}>Switch care space <Icon name="chevron-down" size={16} /></button>
        </div>
      </section>

      <section className="info-card" aria-labelledby="circle-h">
        <h2 id="circle-h">Care circle</h2>
        <ul className="plain member-list">
          {members.map((m) => (
            <li key={m.id} className="member">
              <Avatar person={m} size={40} />
              <div><strong>{m.first}{m.id === me.id ? ' (you)' : ''}</strong><span className="muted">{m.role}</span></div>
              {m.phone && m.id !== me.id && <a className="call" href={`tel:${m.phone.replace(/[^\d+]/g, '')}`} aria-label={`Call ${m.first}, ${m.phone}`}><Icon name="phone" size={18} /></a>}
            </li>
          ))}
        </ul>
        <div className="invite">
          <div><span className="muted">Invite code</span><code aria-label={`Invite code ${dep.inviteCode.split('').join(' ')}`}>{dep.inviteCode}</code></div>
          <Button variant="secondary" icon="copy" onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
        </div>
        <p className="muted">Share this code so family can join {dep.first}’s care circle.</p>
      </section>

      <section className="info-card" aria-labelledby="contacts-h">
        <h2 id="contacts-h">Important contacts</h2>
        {dep.contacts.length ? (
          <ul className="plain">
            {dep.contacts.map((c) => (
              <li key={c.name} className="contact">
                <span><strong>{c.name}</strong>{c.role ? ` · ${c.role}` : ''}</span>
                {c.phone && <a className="call" href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} aria-label={`Call ${c.name}${c.role ? `, ${c.role}` : ''}, ${c.phone}`}><Icon name="phone" size={18} /> {c.phone}</a>}
              </li>
            ))}
          </ul>
        ) : <p className="muted">No contacts yet.</p>}
      </section>
      <section className="info-card" aria-labelledby="meds-h">
        <h2 id="meds-h">Medications</h2>
        {dep.medications.length ? <ul className="plain">{dep.medications.map((m) => (<li key={m}>{m}</li>))}</ul> : <p className="muted">None listed.</p>}
      </section>
      <section className="info-card" aria-labelledby="appt-h">
        <h2 id="appt-h">Next appointment</h2>
        <p>{dep.nextAppointment || <span className="muted">None listed.</span>}</p>
      </section>
      <section className="info-card" aria-labelledby="care-h">
        <h2 id="care-h">Care instructions</h2>
        <p className="prewrap">{dep.instructions || <span className="muted">None listed.</span>}</p>
      </section>
      <Button variant="secondary" icon="user" onClick={() => nav.go('me')}>Your profile &amp; settings</Button>
    </Page>
  );
}
