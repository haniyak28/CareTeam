import { useEffect, useRef } from 'react';
import { useNav } from './state/nav';
import { useStore } from './state/store';
import TabBar from './components/TabBar';
import Toast from './components/Toast';
import { Button, Icon } from './components/ui';
import Welcome from './screens/Welcome';
import SignIn from './screens/SignIn';
import Home from './screens/Home';
import Dependents from './screens/Dependents';
import CreateSpace from './screens/CreateSpace';
import JoinSpace from './screens/JoinSpace';
import Calendar from './screens/Calendar';
import AddTask from './screens/AddTask';
import Availability from './screens/Availability';
import MyAvailability from './screens/MyAvailability';
import TaskDetails from './screens/TaskDetails';
import CoverRequest from './screens/CoverRequest';
import CompleteTask from './screens/CompleteTask';
import Tasks from './screens/Tasks';
import Updates from './screens/Updates';
import ShareUpdate from './screens/ShareUpdate';
import Profile from './screens/Profile';
import EditDependent from './screens/EditDependent';
import Me from './screens/Me';
import Notifications from './screens/Notifications';
import NoSpace from './screens/NoSpace';

const SCREENS = {
  welcome: Welcome,
  signin: () => <SignIn mode="signin" />,
  signup: () => <SignIn mode="signup" />,
  home: Home, dependents: Dependents, createSpace: CreateSpace, joinSpace: JoinSpace,
  calendar: Calendar, addTask: AddTask, availability: Availability, myAvailability: MyAvailability,
  task: TaskDetails, cover: CoverRequest, complete: CompleteTask, tasks: Tasks,
  updates: Updates, shareUpdate: ShareUpdate, profile: Profile, editDependent: EditDependent,
  me: Me, notifications: Notifications,
};
const PUBLIC = ['welcome', 'signin', 'signup'];
const WITHOUT_SPACE = ['createSpace', 'joinSpace', 'me', 'notifications'];

export default function App() {
  const nav = useNav();
  const { phase, snap, me } = useStore();
  const mainRef = useRef(null);
  const first = useRef(true);

  const signedIn = Boolean(me);
  let screen = signedIn || PUBLIC.includes(nav.screen) ? nav.screen : 'welcome';
  if (signedIn && PUBLIC.includes(screen)) screen = 'home';
  const noSpace = signedIn && snap.dependents.length === 0 && !WITHOUT_SPACE.includes(screen);
  const Screen = noSpace ? NoSpace : SCREENS[screen] ?? Home;
  const key = `${nav.depth}:${screen}:${noSpace}:${JSON.stringify(nav.params)}`;

  useEffect(() => {
    if (phase !== 'ready') return;
    const h1 = document.querySelector('[data-page-title]');
    document.title = h1 ? `${h1.textContent} · CareTeam` : 'CareTeam';
    if (mainRef.current) mainRef.current.scrollTop = 0;
    if (first.current) { first.current = false; return; }
    h1?.focus({ preventScroll: true });
  }, [key, phase]);

  // Signing out (or an expired session) returns to the welcome screen.
  useEffect(() => {
    if (phase !== 'ready') return;
    if (!signedIn && !PUBLIC.includes(nav.screen)) nav.reset('welcome');
    if (signedIn && PUBLIC.includes(nav.screen) && nav.depth === 1) nav.replace('home');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, phase]);

  if (phase === 'booting') {
    return <div className="boot" role="status"><div><div className="logo" aria-hidden="true"><Icon name="heart" size={34} /></div><p>Loading CareTeam…</p></div></div>;
  }
  if (phase === 'failed') {
    return (
      <div className="boot" role="alert">
        <div className="stack">
          <h1 tabIndex={-1} data-page-title>CareTeam couldn’t start</h1>
          <p>Something went wrong while loading your care circle.</p>
          <Button onClick={() => window.location.reload()}>Try again</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector('[data-page-title]')?.focus(); }}>Skip to main content</a>
      <main id="main" ref={mainRef} className="main" key={key}>
        <Screen />
      </main>
      <Toast />
      {signedIn && nav.isTab && !noSpace && <TabBar />}
    </div>
  );
}
