import { useState } from 'react';
import Page from '../components/Page';
import ErrorSummary, { focusField } from '../components/ErrorSummary';
import { Button, Icon, TextField } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';

export default function EditDependent() {
  const { dependent: dep, run } = useStore();
  const nav = useNav();
  const [v, setV] = useState({ name: dep.name, relation: dep.relation, age: dep.age ?? '', nextAppointment: dep.nextAppointment, instructions: dep.instructions });
  const [meds, setMeds] = useState(dep.medications.length ? dep.medications : ['']);
  const [contacts, setContacts] = useState(dep.contacts.length ? dep.contacts : [{ name: '', role: '', phone: '' }]);
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    const next = {};
    if (!v.name.trim()) next.name = 'Enter their name.';
    if (v.age !== '' && !/^\d{1,3}$/.test(String(v.age))) next.age = 'Enter age as a number, or leave it blank.';
    setErrors(next);
    if (Object.keys(next).length) return focusField('dep', next);
    const res = await run('updateDependent', { id: dep.id, ...v, medications: meds.filter((m) => m.trim()), contacts: contacts.filter((c) => c.name.trim()) }, { success: `${v.name.split(' ')[0]}’s profile saved.` });
    if (res.ok) nav.back();
  }

  return (
    <Page title={`Edit ${dep.first}’s profile`} back>
      <form onSubmit={save} noValidate className="stack stack--lg">
        <ErrorSummary errors={errors} prefix="dep" />
        <TextField id="dep-name" label="Name" value={v.name} onChange={set('name')} error={errors.name} />
        <div className="row">
          <TextField label="Relationship" value={v.relation} onChange={set('relation')} />
          <TextField id="dep-age" label="Age" inputMode="numeric" value={v.age} onChange={set('age')} error={errors.age} />
        </div>
        <TextField label="Next appointment" value={v.nextAppointment} onChange={set('nextAppointment')} />
        <TextField label="Care instructions" multiline rows={4} value={v.instructions} onChange={set('instructions')} />

        <fieldset className="repeater">
          <legend className="section-title">Medications</legend>
          {meds.map((m, i) => (
            <div className="repeater__row" key={i}>
              <TextField label={`Medication ${i + 1}`} value={m} onChange={(e) => setMeds((x) => x.map((y, j) => (j === i ? e.target.value : y)))} placeholder="e.g. Metformin 500 mg, with breakfast" />
              <Button variant="ghost" className="repeater__remove" aria-label={`Remove medication ${i + 1}`} onClick={() => setMeds((x) => (x.length > 1 ? x.filter((_, j) => j !== i) : ['']))}><Icon name="trash" size={20} /></Button>
            </div>
          ))}
          <Button variant="secondary" icon="plus" onClick={() => setMeds((x) => [...x, ''])}>Add a medication</Button>
        </fieldset>

        <fieldset className="repeater">
          <legend className="section-title">Important contacts</legend>
          {contacts.map((c, i) => (
            <div className="repeater__row repeater__row--contact" key={i}>
              <TextField label={`Contact ${i + 1} name`} value={c.name} onChange={(e) => setContacts((x) => x.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))} />
              <TextField label={`Contact ${i + 1} role`} value={c.role} onChange={(e) => setContacts((x) => x.map((y, j) => (j === i ? { ...y, role: e.target.value } : y)))} />
              <TextField label={`Contact ${i + 1} phone`} type="tel" value={c.phone} onChange={(e) => setContacts((x) => x.map((y, j) => (j === i ? { ...y, phone: e.target.value } : y)))} />
              <Button variant="ghost" className="repeater__remove" aria-label={`Remove contact ${i + 1}`} onClick={() => setContacts((x) => (x.length > 1 ? x.filter((_, j) => j !== i) : [{ name: '', role: '', phone: '' }]))}><Icon name="trash" size={20} /> Remove</Button>
            </div>
          ))}
          <Button variant="secondary" icon="plus" onClick={() => setContacts((x) => [...x, { name: '', role: '', phone: '' }])}>Add a contact</Button>
        </fieldset>

        <Button type="submit">Save profile</Button>
      </form>
    </Page>
  );
}
