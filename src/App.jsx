import { useEffect, useRef } from 'react';
import { useNav } from './state/nav';
import { useStore } from './state/store';
import TabBar from './components/TabBar';
import Toast from './components/Toast';
import Welcome from './screens/Welcome';
import SignIn from './screens/SignIn';
import Home from './screens/Home';
import Dependents from './screens/Dependents';
import Calendar from './screens/Calendar';
import AddTask from './screens/AddTask';
import Availability from './screens/Availability';
import MyAvailability from './screens/MyAvailability';
import TaskDetails from './screens/TaskDetails';
import CompleteTask from './screens/CompleteTask';
import Tasks from './screens/Tasks';
import Updates from './screens/Updates';
import ShareUpdate from './screens/ShareUpdate';
import Profile from './screens/Profile';

const SCREENS = {
  welcome: Welcome,
  signin: () => <SignIn mode="signin" />,
  signup: () => <SignIn mode="signup" />,
  home: Home,
  dependents: Dependents,
  calendar: Calendar,
  addTask: AddTask,
  availability: Availability,
  myAvailability: MyAvailability,
  task: TaskDetails,
  complete: CompleteTask,
  tasks: Tasks,
  updates: Updates,
  shareUpdate: ShareUpdate,
  profile: Profile,
};
const PUBLIC = ['welcome', 'signin', 'signup'];

export default function App() {
  const nav = useNav();
  const { state } = useStore();
  const mainRef = useRef(null);
  const first = useRef(true);

  const signedIn = Boolean(state.userId);
  const screen = signedIn || PUBLIC.includes(nav.screen) ? nav.screen : 'welcome';
  const Screen = SCREENS[screen];
  const key = `${nav.depth}:${screen}:${JSON.stringify(nav.params)}`;

  // After each navigation: reset scroll, move focus to the new screen's <h1>, update the title.
  useEffect(() => {
    const h1 = document.querySelector('[data-page-title]');
    document.title = h1 ? `${h1.textContent} · CareTeam` : 'CareTeam';
    if (mainRef.current) mainRef.current.scrollTop = 0;
    if (first.current) {
      first.current = false;
      return;
    }
    h1?.focus({ preventScroll: true });
  }, [key]);

  return (
    <div className="app">
      <a
        className="skip-link" href="#main"
        onClick={(e) => { e.preventDefault(); document.querySelector('[data-page-title]')?.focus(); }}
      >
        Skip to main content
      </a>
      <main id="main" ref={mainRef} className="main" key={key}>
        <Screen />
      </main>
      <Toast />
      {signedIn && nav.isTab && <TabBar />}
    </div>
  );
}
