import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { initialState, blankDraft, COLORS } from '../data/seed';
import { TODAY, nowMinutes, formatTime } from '../lib/time';
import { caregiverById, currentUser, availabilityLabel, isFree } from '../lib/selectors';

const StoreContext = createContext(null);
let counter = 100;
const nextId = (prefix) => `${prefix}-${++counter}`;
const say = (text) => ({ id: nextId('m'), text });

const TEXT_SIZES = { normal: '100%', large: '118%', xlarge: '136%' };

function readTextSize() {
  try {
    const v = window.localStorage.getItem('careteam-text-size');
    return v && TEXT_SIZES[v] ? v : 'normal';
  } catch {
    return 'normal';
  }
}

function makeUpdate(state, fields) {
  return { id: nextId('u'), dependentId: state.dependentId, authorId: state.userId, date: TODAY, at: nowMinutes(), important: false, body: '', ...fields };
}

function reducer(state, action) {
  switch (action.type) {
    case 'SIGN_IN':
      return { ...state, userId: action.userId };
    case 'CREATE_ACCOUNT': {
      const first = action.name.trim().split(/\s+/)[0];
      const id = nextId('c');
      const caregiver = {
        id, name: action.name.trim(), first, role: 'Family caregiver',
        color: COLORS[state.caregivers.length % COLORS.length],
      };
      return {
        ...state,
        userId: id,
        caregivers: [...state.caregivers, caregiver],
        availability: { ...state.availability, [id]: { status: 'available', from: '09:00', to: '21:00' } },
        dependents: state.dependents.map((d) => (d.id === 'robert' ? { ...d, circle: [...d.circle, id] } : d)),
      };
    }
    case 'SIGN_OUT':
      return { ...state, userId: null, draft: null, message: null };
    case 'SET_DEPENDENT':
      return { ...state, dependentId: action.id };
    case 'CLEAR_MESSAGE':
      return { ...state, message: null };

    case 'SET_DRAFT':
      return { ...state, draft: { ...(state.draft ?? blankDraft()), ...action.patch } };
    case 'CLEAR_DRAFT':
      return { ...state, draft: null };

    case 'ASSIGN': {
      const task = state.tasks.find((t) => t.id === action.taskId);
      const assignee = caregiverById(state, action.caregiverId);
      const actor = currentUser(state);
      const free = isFree(state.availability[assignee.id], task.time) && task.date === TODAY;
      const update = makeUpdate(state, {
        kind: 'assigned',
        dependentId: task.dependentId,
        title: `Assigned ${task.title.toLowerCase()} to ${assignee.first}`,
        body: free ? `${assignee.first} is available at ${formatTime(task.time)}.` : '',
      });
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === task.id ? { ...t, assigneeId: assignee.id } : t)),
        updates: [update, ...state.updates],
        notices:
          assignee.id !== actor.id
            ? [...state.notices.filter((n) => !(n.taskId === task.id)), { id: nextId('n'), userId: assignee.id, taskId: task.id, text: `${actor.first} assigned you a task` }]
            : state.notices,
        message: say(assignee.id === actor.id ? `You are now responsible for “${task.title}”.` : `Assigned to ${assignee.first}. ${assignee.first} has been notified.`),
      };
    }

    case 'COMPLETE': {
      const task = state.tasks.find((t) => t.id === action.taskId);
      const actor = currentUser(state);
      const at = nowMinutes();
      const update = makeUpdate(state, {
        kind: 'completed',
        dependentId: task.dependentId,
        title: `Completed: ${task.title}`,
        body: action.share ? action.note.trim() : '',
      });
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === task.id
            ? { ...t, status: 'completed', assigneeId: t.assigneeId ?? actor.id, completedBy: actor.id, completedOn: TODAY, completedAt: at, handoffNote: action.note.trim() }
            : t,
        ),
        updates: [update, ...state.updates],
        notices: state.notices.filter((n) => n.taskId !== task.id),
        message: say(action.share ? 'Task completed. Your note was shared with the care team.' : 'Task completed.'),
      };
    }

    case 'ADD_TASK': {
      const d = action.task;
      const actor = currentUser(state);
      const task = { id: nextId('t'), dependentId: state.dependentId, notes: [], handoffNote: '', status: 'upcoming', ...d };
      const assignee = task.assigneeId ? caregiverById(state, task.assigneeId) : null;
      const update = makeUpdate(state, {
        kind: 'added',
        title: `Added a task: ${task.title}`,
        body: assignee ? `Assigned to ${assignee.first}.` : 'Nobody is assigned yet.',
      });
      return {
        ...state,
        tasks: [...state.tasks, task],
        updates: [update, ...state.updates],
        notices:
          assignee && assignee.id !== actor.id
            ? [...state.notices, { id: nextId('n'), userId: assignee.id, taskId: task.id, text: `${actor.first} assigned you a task` }]
            : state.notices,
        draft: null,
        message: say(`Task “${task.title}” added${assignee ? ` and assigned to ${assignee.first}` : ' (unassigned)'}.`),
      };
    }

    case 'ADD_UPDATE': {
      const update = makeUpdate(state, { kind: 'note', title: 'Shared an update', body: action.text.trim(), important: action.important });
      return { ...state, updates: [update, ...state.updates], message: say('Update shared with the care team.') };
    }

    case 'SET_AVAILABILITY':
      return {
        ...state,
        availability: { ...state.availability, [action.caregiverId]: action.value },
        message: say(`Availability saved: ${availabilityLabel(action.value)}.`),
      };

    case 'DISMISS_NOTICE':
      return { ...state, notices: state.notices.filter((n) => !(n.taskId === action.taskId && n.userId === action.userId)) };

    case 'RESET':
      return { ...initialState(), userId: state.userId, message: say('Demo data reset.') };

    default:
      return state;
  }
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [textSize, setTextSizeState] = useReducer((_, v) => v, undefined, readTextSize);

  useEffect(() => {
    document.documentElement.style.fontSize = TEXT_SIZES[textSize];
  }, [textSize]);

  const value = useMemo(
    () => ({
      state,
      dispatch,
      textSize,
      setTextSize: (v) => {
        setTextSizeState(v);
        try { window.localStorage.setItem('careteam-text-size', v); } catch { /* storage unavailable */ }
      },
    }),
    [state, textSize],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
