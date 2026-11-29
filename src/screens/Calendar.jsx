import { useState } from 'react';
import Page from '../components/Page';
import TaskCard from '../components/TaskCard';
import { Button, Icon } from '../components/ui';
import { useStore } from '../state/store';
import { useNav } from '../state/nav';
import { byDateTime, currentDependent, tasksForDependent } from '../lib/selectors';
import { addDays, dayOfMonth, longDate, monthName, parseDate, TODAY, weekStart, weekdayName } from '../lib/time';

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const kind = (t) => (t.category === 'Medication' ? 'med' : t.category === 'Appointment' ? 'appt' : 'other');

export default function Calendar() {
  const { state } = useStore();
  const nav = useNav();
  const dep = currentDependent(state);
  const [selected, setSelected] = useState(TODAY);
  const [start, setStart] = useState(weekStart(TODAY));
  const all = tasksForDependent(state);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const dayTasks = all.filter((t) => t.date === selected).sort(byDateTime);
  const shift = (n) => {
    const next = addDays(start, n * 7);
    setStart(next);
    setSelected(next);
  };

  return (
    <Page
      title="Shared calendar"
      subtitle={`${dep.first}’s care · All caregivers`}
      action={<Button variant="small" icon="plus" onClick={() => nav.go('addTask')}>Add</Button>}
    >
      <div className="week">
        <div className="week__head">
          <button type="button" className="icon-btn" onClick={() => shift(-1)} aria-label="Previous week"><Icon name="chevron-left" /></button>
          <h2>{monthName(selected)} {parseDate(selected).getFullYear()}</h2>
          <button type="button" className="icon-btn" onClick={() => shift(1)} aria-label="Next week"><Icon name="chevron-right" /></button>
        </div>
        <div className="week__days" role="group" aria-label="Days of the week">
          {days.map((d, i) => {
            const list = all.filter((t) => t.date === d);
            const kinds = [...new Set(list.map(kind))];
            return (
              <button
                key={d} type="button" className="day" aria-pressed={selected === d}
                aria-label={`${longDate(d)}${d === TODAY ? ', today' : ''}, ${list.length} ${list.length === 1 ? 'responsibility' : 'responsibilities'}`}
                onClick={() => setSelected(d)}
              >
                <span className="day__letter" aria-hidden="true">{LETTERS[i]}</span>
                <span className="day__num" aria-hidden="true">{dayOfMonth(d)}</span>
                <span className="day__dots" aria-hidden="true">{kinds.map((k) => <i key={k} className={`dot dot--${k}`} />)}</span>
              </button>
            );
          })}
        </div>
        <ul className="legend" aria-label="Colour key">
          <li><i className="dot dot--med" /> Medication</li>
          <li><i className="dot dot--appt" /> Appointments</li>
          <li><i className="dot dot--other" /> Errands &amp; other</li>
        </ul>
      </div>

      <section aria-labelledby="day-h" className="section">
        <h2 id="day-h">{weekdayName(selected)}, {dayOfMonth(selected)} {monthName(selected)}</h2>
        <p className="muted">{dayTasks.length} {dayTasks.length === 1 ? 'responsibility' : 'responsibilities'}</p>
        {dayTasks.length ? dayTasks.map((t) => <TaskCard key={t.id} task={t} showDue={false} />) : (
          <div className="empty"><div><p className="empty__title">Nothing planned</p><p>No tasks on this day yet.</p></div></div>
        )}
      </section>
    </Page>
  );
}
