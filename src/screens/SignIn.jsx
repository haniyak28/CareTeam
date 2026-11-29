import { useState } from 'react';
import { Button, Icon, TextField } from '../components/ui';
import ErrorSummary, { focusField } from '../components/ErrorSummary';
import { useNav } from '../state/nav';
import { useStore } from '../state/store';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEMO = [{ first: 'Sarah', email: 'sarah@careteam.app' }, { first: 'Ahmed', email: 'ahmed@careteam.app' }, { first: 'Emily', email: 'emily@careteam.app' }];

export default function SignIn({ mode }) {
  const nav = useNav();
  const { signIn, signUp, switchUser, modeLabel } = useStore();
  const signup = mode === 'signup';
  const [values, setValues] = useState({ name: '', email: '', password: '', code: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (signup && !values.name.trim()) next.name = 'Enter your name so your care circle knows who you are.';
    if (!values.email.trim()) next.email = 'Enter your email address.';
    else if (!EMAIL.test(values.email.trim())) next.email = 'Enter an email like you@example.com.';
    if (!values.password) next.password = 'Enter your password.';
    else if (signup && values.password.length < 8) next.password = 'Use at least 8 characters.';
    setErrors(next);
    if (Object.keys(next).length) return focusField('auth', next);
    setBusy(true);
    const res = signup
      ? await signUp({ name: values.name.trim(), email: values.email.trim(), password: values.password, inviteCode: values.code.trim() })
      : await signIn(values.email.trim(), values.password);
    setBusy(false);
    if (!res.ok) {
      const key = /invite/i.test(res.error) ? 'code' : 'email';
      const msg = { [key === 'code' ? 'code' : signup ? 'email' : 'password']: res.error };
      setErrors(msg);
      return focusField('auth', msg);
    }
    nav.reset('home');
  }

  async function demo(email) {
    setBusy(true);
    const res = await switchUser(email);
    setBusy(false);
    if (res.ok) nav.reset('home');
  }

  return (
    <div className="auth">
      <button type="button" className="back-btn" onClick={nav.back}><Icon name="chevron-left" size={22} /><span>Back</span></button>
      <div className="auth__brand">
        <div className="logo logo--sm" aria-hidden="true"><Icon name="heart" size={24} /></div>
        <span className="auth__brand-name">CareTeam</span>
      </div>
      <h1 id="page-title" tabIndex={-1} data-page-title>{signup ? 'Create your account' : 'Welcome back'}</h1>
      <p className="subtitle">{signup ? 'Join your care circle and share the load.' : 'Sign in to stay connected with your care circle.'}</p>

      <form onSubmit={submit} noValidate className="stack">
        <ErrorSummary errors={errors} prefix="auth" />
        {signup && <TextField id="auth-name" label="Your name" autoComplete="name" value={values.name} onChange={set('name')} error={errors.name} />}
        <TextField id="auth-email" label="Email address" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={values.email} onChange={set('email')} error={errors.email} />
        <TextField id="auth-password" label="Password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} hint={signup ? 'At least 8 characters.' : undefined} value={values.password} onChange={set('password')} error={errors.password} />
        {signup && <TextField id="auth-code" label="Invite code (optional)" autoComplete="off" autoCapitalize="characters" hint="Have a code from a family member? Enter it to join their care circle now." value={values.code} onChange={set('code')} error={errors.code} />}
        <Button type="submit" disabled={busy}>{busy ? 'One moment…' : signup ? 'Create account' : 'Sign in'}</Button>
      </form>

      <p className="auth__switch">
        {signup ? 'Already have an account? ' : 'New to CareTeam? '}
        <button type="button" className="link" onClick={() => nav.replace(signup ? 'signin' : 'signup')}>{signup ? 'Sign in' : 'Create account'}</button>
      </p>

      {!signup && (
        <section className="demo-accounts" aria-labelledby="demo-h">
          <h2 id="demo-h" className="eyebrow">Try the prototype</h2>
          <p className="muted">One tap signs you in as a demo caregiver. Their password is “careteam”.</p>
          <div className="btn-row">
            {DEMO.map((d) => (<Button key={d.email} variant="secondary" disabled={busy} onClick={() => demo(d.email)}>Continue as {d.first}</Button>))}
          </div>
          {modeLabel && <p className="status-line"><span className="status-dot" aria-hidden="true" />{modeLabel}</p>}
        </section>
      )}
    </div>
  );
}
