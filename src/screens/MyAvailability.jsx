import { useState } from 'react';
import Page from '../components/Page';
import { Button, Segmented, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { availabilityLabel, currentDependent, currentUser } from '../lib/selectors';
import { longDate, toMin, TODAY } from '../lib/time';

export default function MyAvailability() {
  const { state, dispatch } = useStore();
  const nav = useNav();
  const user = currentUser(state);
  const dep = currentDependent(state);
  const saved = state.availability[user.id];
  const [status, setStatus] = useState(saved.status);
  const [from, setFrom] = useState(saved.from ?? '09:00');
  const [to, setTo] = useState(saved.to ?? '18:00');
  const [error, setError] = useState('');

  function save(e) {
    e.preventDefault();
    if (!to) return setError('Choose an end time.');
    if (status === 'available' && (!from || toMin(to) <= toMin(from))) {
      setError('The end time must be after the start time.');
      document.getElementById('avail-to')?.focus();
      return;
    }
    setError('');
    dispatch({ type: 'SET_AVAILABILITY', caregiverId: user.id, value: status === 'available' ? { status, from, to } : { status, to } });
    nav.back();
  }

  return (
    <Page title="My availability" subtitle={`${user.first} · Visible to ${dep.first}’s care circle`} back>
      <p className="pill-tag">{longDate(TODAY)}</p>
      <div className="summary-card" aria-live="polite">
        <p className="summary-card__title">{availabilityLabel(saved)}</p>
        <p>Other caregivers can plan around your time.</p>
      </div>
      <form onSubmit={save} className="stack stack--lg" noValidate>
        <Segmented legend="Availability" name="status" value={status} onChange={setStatus} options={[{ value: 'available', label: 'Available' }, { value: 'unavailable', label: 'Unavailable' }]} />
        <div className="row">
          {status === 'available' && <TextField id="avail-from" label="From" type="time" value={from} onChange={(e) => setFrom(e.target.value)} />}
          <TextField id="avail-to" label={status === 'available' ? 'To' : 'Unavailable until'} type="time" value={to} onChange={(e) => setTo(e.target.value)} error={error} />
        </div>
        <Button type="submit">Save availability</Button>
      </form>
    </Page>
  );
}
