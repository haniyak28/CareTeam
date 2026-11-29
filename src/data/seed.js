import { TODAY, addDays, toMin } from '../lib/time';

export const CATEGORIES = ['Appointment', 'Medication', 'Transport', 'Groceries', 'Errands', 'Other'];
export const REPEATS = ['Does not repeat', 'Daily', 'Weekly', 'Monthly'];

export const COLORS = ['#17635B', '#1F4E79', '#7A4A00', '#6B2D7B', '#9B1C13', '#14552F'];

export const caregivers = [
  { id: 'sarah', name: 'Sarah Williams', first: 'Sarah', role: 'Daughter · Coordinator', color: '#17635B' },
  { id: 'ahmed', name: 'Ahmed Williams', first: 'Ahmed', role: 'Son', color: '#1F4E79' },
  { id: 'emily', name: 'Emily Chen', first: 'Emily', role: 'Professional caregiver', color: '#7A4A00' },
];

// status "unavailable" means "busy until `to`"; "available" is a window from → to.
export const availability = {
  sarah: { status: 'unavailable', to: '18:00' },
  ahmed: { status: 'available', from: '14:00', to: '18:00' },
  emily: { status: 'available', from: '09:00', to: '13:00' },
};

export const dependents = [
  {
    id: 'robert',
    name: 'Robert Williams',
    first: 'Robert',
    relation: 'Your father',
    short: 'Father',
    age: 74,
    circle: ['sarah', 'ahmed', 'emily'],
    contacts: [
      { name: 'Sarah', role: 'Primary contact', phone: '(555) 010-3381' },
      { name: 'Dr. Patel', role: 'Family doctor', phone: '(555) 010-1048' },
    ],
    medications: ['Lisinopril · 10 mg, each morning', 'Vitamin D · 1,000 IU, with breakfast'],
    nextAppointment: 'Physiotherapy · Wed 17 June, 10:00 AM · Oakwood Clinic',
    instructions: 'Prefers a call before visitors arrive. Use the side entrance. Encourage short walks and keep water within reach.',
    color: '#1F4E79',
  },
  {
    id: 'maya',
    name: 'Maya Williams',
    first: 'Maya',
    relation: 'Your daughter',
    short: 'Daughter',
    age: 8,
    circle: ['sarah', 'ahmed'],
    contacts: [
      { name: 'Sarah', role: 'Parent', phone: '(555) 010-3381' },
      { name: 'Maple Grove School', role: 'Front office', phone: '(555) 010-7720' },
    ],
    medications: ['Allergy tablet · 5 mg, as needed'],
    nextAppointment: 'Swimming lesson · Thu 18 June, 4:30 PM · Lakeside Pool',
    instructions: 'Pick up from the side gate. Pack a water bottle and a swim towel on lesson days.',
    color: '#6B2D7B',
  },
];

const t = (o) => ({ description: '', instructions: '', notes: [], repeat: 'Does not repeat', by: false, handoffNote: '', ...o });

export const tasks = [
  t({
    id: 't-meds', dependentId: 'robert', title: 'Morning medication', category: 'Medication',
    date: TODAY, time: '08:00', assigneeId: 'emily', status: 'completed', repeat: 'Daily',
    description: "Give Robert his morning tablets with breakfast.",
    completedBy: 'emily', completedOn: TODAY, completedAt: toMin('08:20'),
    handoffNote: 'Gave both tablets with breakfast. He ate most of his toast.',
  }),
  t({
    id: 't-walk', dependentId: 'robert', title: 'Morning walk', category: 'Other',
    date: TODAY, time: '09:00', assigneeId: 'sarah', status: 'completed',
    description: 'A short walk around the block to keep him moving.',
    completedBy: 'sarah', completedOn: TODAY, completedAt: toMin('09:30'),
    handoffNote: '20 minutes around the block. He was in good spirits.',
  }),
  t({
    id: 't-meals', dependentId: 'robert', title: 'Prepare weekly meals', category: 'Other',
    date: TODAY, time: '12:30', assigneeId: 'emily', status: 'in-progress',
    description: "Cook and portion Robert's lunches and dinners for the week.",
    instructions: 'Low-salt recipes only. Label each container with the day.',
    notes: [{ by: 'sarah', date: addDays(TODAY, -2), at: toMin('18:10'), text: 'He enjoyed the chicken soup last week; make that again if you can.' }],
  }),
  t({
    id: 't-rx', dependentId: 'robert', title: 'Prescription pickup', category: 'Medication',
    date: TODAY, time: '17:00', by: true, assigneeId: null, status: 'upcoming',
    description: "Collect Robert's monthly prescription refills from Greenway Pharmacy.",
    instructions: "Greenway Pharmacy · 24 Oak Street\nAsk for lisinopril and vitamin D refills.\nBring Robert's prescription card.\nPharmacy closes at 6:00 PM.",
    notes: [{ by: 'sarah', date: TODAY, at: toMin('08:45'), text: "Please leave the refills in Dad's kitchen cabinet and add a note once collected." }],
  }),
  t({
    id: 't-checkin', dependentId: 'robert', title: 'Evening check-in', category: 'Other',
    date: TODAY, time: '19:00', assigneeId: 'sarah', status: 'upcoming',
    description: 'Visit or call to make sure Robert has what he needs for the night.',
    instructions: 'Check the front door is locked and the stove is off.',
  }),
  t({
    id: 't-physio', dependentId: 'robert', title: 'Physiotherapy visit', category: 'Appointment',
    date: addDays(TODAY, 1), time: '10:00', assigneeId: 'sarah', status: 'upcoming',
    description: "Robert's weekly physiotherapy session at Oakwood Clinic.",
    instructions: 'Oakwood Clinic · 80 Maple Avenue\nWear loose clothing.\nBring the exercise sheet from last visit.',
    notes: [{ by: 'ahmed', date: TODAY, at: toMin('09:12'), text: 'Appointment note: park in the rear lot, the front is closed for repairs.' }],
  }),
  t({
    id: 't-dental', dependentId: 'robert', title: 'Book dental checkup', category: 'Appointment',
    date: addDays(TODAY, -1), time: '16:00', assigneeId: 'sarah', status: 'overdue',
    description: "Arrange Robert's routine dental checkup and share the confirmed appointment.",
    instructions: "Call Oak Dental · (555) 010-4412\nBook Robert's routine dental checkup.\nRequest a late-morning appointment.\nShare the confirmed date with the team.",
    notes: [{ by: 'emily', date: addDays(TODAY, -1), at: toMin('10:00'), text: "Robert prefers a late-morning appointment. Please check Sarah's availability first." }],
  }),
  t({
    id: 't-school', dependentId: 'maya', title: 'School pickup', category: 'Transport',
    date: TODAY, time: '15:30', by: true, assigneeId: 'ahmed', status: 'upcoming',
    description: 'Pick Maya up from the side gate at Maple Grove School.',
  }),
  t({
    id: 't-swim', dependentId: 'maya', title: 'Swimming lesson', category: 'Appointment',
    date: addDays(TODAY, 2), time: '16:30', assigneeId: null, status: 'upcoming',
    description: 'Drop Maya at Lakeside Pool and stay for the lesson.',
  }),
];

export const updates = [
  { id: 'u1', dependentId: 'robert', authorId: 'emily', date: TODAY, at: toMin('08:20'), kind: 'completed', title: 'Completed: Morning medication', body: 'Gave both tablets with breakfast. He ate most of his toast.', important: false },
  { id: 'u2', dependentId: 'robert', authorId: 'sarah', date: TODAY, at: toMin('09:30'), kind: 'completed', title: 'Completed: Morning walk', body: '20 minutes around the block. He was in good spirits.', important: false },
  { id: 'u3', dependentId: 'robert', authorId: 'ahmed', date: TODAY, at: toMin('09:12'), kind: 'note', title: 'Added an appointment note', body: 'Physiotherapy visit: park in the rear lot, the front is closed for repairs.', important: true },
];

export const initialState = () => ({
  userId: null,
  dependentId: 'robert',
  caregivers: caregivers.map((c) => ({ ...c })),
  availability: JSON.parse(JSON.stringify(availability)),
  dependents: dependents.map((d) => ({ ...d, circle: [...d.circle] })),
  tasks: JSON.parse(JSON.stringify(tasks)),
  updates: JSON.parse(JSON.stringify(updates)),
  notices: [],
  draft: null,
  message: null,
});

export const blankDraft = () => ({
  title: '', description: '', category: 'Other', date: TODAY, time: '10:00', by: true,
  assigneeId: null, instructions: '', repeat: 'Does not repeat',
});
