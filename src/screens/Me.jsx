import { useState } from 'react';
import Page from '../components/Page';
import { Avatar, Button, Icon, Segmented, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { availabilityLabel, blocksFor, effectiveWindows } from '../lib/selectors';
import { today } from '../lib/time';

const DEMO = [['Sarah', 'sarah@careteam.app'], ['Ahmed', 'ahmed@careteam.app'], ['Emily', 'emily@careteam.app']];

export default function Me() {
  const { snap, me, run, textSize, setTextSize, signOut, switchUser, resetDemo, modeLabel, online } = useStore();
  const nav = useNav();
  const [name, setName] = useState(me.name);
  const [phone, setPhone] = useState(me.phone ?? '');
  const [error, setError] = useState('');
  const [cat, setCat] = useState('');
  const [catError, setCatError] = useState('');
  const unread = snap.notifications.filter((n) => !n.read).length;

  async function save(e) {
    e.preventDefault();
    if (!name.trim()) { setError('Enter your name.'); document.getElementById('me-name')?.focus(); return; }
    setError('');
    await run('updateMe', { name, phone }, { success: 'Your details were saved.' });
  }

  async function addCat(e) {
    e.preventDefault();
    if (!cat.trim()) return;
    const res = await run('addCategory', { name: cat }, { success: `Added “${cat.trim()}”.` });
    if (res.ok) { setCat(''); setCatError(''); } else setCatError(res.error);
  }

  return (
    <Page title="Your profile" back={nav.depth > 1}>
      <section className="profile-hero" aria-label={`Signed in as ${me.name}`}>
        <Avatar person={me} size={64} />
        <div><p className="profile-hero__name">{me.name}</p><p className="muted">{me.email}</p></div>
      </section>

      <form onSubmit={save} noValidate className="stack" aria-label="Personal details">
        <TextField id="me-name" label="Name" value={name} onChange={(e) => setName(e.target.value)} error={error} autoComplete="name" />
        <TextField label="Phone (shown to your care circle)" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
        <Button type="submit" variant="secondary">Save details</Button>
      </form>

      <section className="section" aria-labelledby="my-links-h">
        <h2 id="my-links-h">Your time</h2>
        <div className="info-card">
          <div className="info-row"><span className="info-row__icon"><Icon name="clock" size={20} /></span><div><span className="info-row__label">My availability today</span><span>{blocksFor(snap, me.id, today()).length ? `${availabilityLabel(effectiveWindows(snap, me.id, today()))} (after your tasks)` : availabilityLabel(effectiveWindows(snap, me.id, today()))}</span></div></div>
        </div>
        <Button variant="secondary" icon="clock" onClick={() => nav.go('myAvailability')}>Edit my availability</Button>
        <Button variant="secondary" icon="bell" onClick={() => nav.go('notifications')}>Notifications{unread ? ` (${unread} unread)` : ''}</Button>
        <Button variant="secondary" icon="users" onClick={() => nav.go('dependents')}>Care spaces</Button>
      </section>

      <section className="section" aria-labelledby="cats-h">
        <h2 id="cats-h">Your task categories</h2>
        <p className="muted">Add your own, such as Exercise or Self-care. They appear when you add a task and are only in your list.</p>
        {(me.categories ?? []).length > 0 && (
          <ul className="plain stack">
            {me.categories.map((c) => (
              <li key={c} className="static-row">
                <span>{c}</span>
                <Button variant="ghost" aria-label={`Remove category ${c}`} onClick={() => run('removeCategory', { name: c }, { success: `Removed “${c}”. Tasks keep their category.` })}><Icon name="trash" size={20} /></Button>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={addCat} className="stack" noValidate>
          <TextField label="New category" maxLength={30} value={cat} error={catError} onChange={(e) => { setCat(e.target.value); setCatError(''); }} />
          <Button type="submit" variant="secondary" icon="plus" disabled={!cat.trim()}>Add category</Button>
        </form>
      </section>

      <section className="section" aria-labelledby="disp-h">
        <h2 id="disp-h">Display</h2>
        <Segmented legend="Text size" name="textsize" value={textSize} onChange={setTextSize} options={[{ value: 'normal', label: 'Standard' }, { value: 'large', label: 'Large' }, { value: 'xlarge', label: 'Extra large' }]} />
      </section>

      <section className="section" aria-labelledby="demo-h">
        <h2 id="demo-h">Prototype tools</h2>
        <p className="muted">See the app as another caregiver, for example to receive an assignment. Open a second window as someone else to watch changes arrive live.</p>
        <Segmented legend="View the app as" name="user" value={me.email}
          onChange={(email) => switchUser(email)} options={DEMO.map(([first, email]) => ({ value: email, label: first }))} />
        <p className="status-line"><span className={`status-dot ${online ? '' : 'status-dot--off'}`} aria-hidden="true" />{online ? modeLabel : 'Offline. Reconnecting…'}</p>
        <div className="stack">
          <Button variant="secondary" icon="swap" onClick={resetDemo}>Reset demo data</Button>
          <Button variant="secondary" icon="logout" onClick={async () => { await signOut(); nav.reset('welcome'); }}>Sign out</Button>
        </div>
      </section>
    </Page>
  );
}
