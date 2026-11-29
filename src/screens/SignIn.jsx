import { useState } from 'react';
import { Button, Icon, TextField } from '../components/ui';
import { useNav } from '../state/nav';
import { useStore } from '../state/store';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignIn({ mode }) {
  const nav = useNav();
  const { dispatch } = useStore();
  const signup = mode === 'signup';
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

  function submit(e) {
    e.preventDefault();
    const next = {};
    if (signup && !values.name.trim()) next.name = 'Enter your name so your care circle knows who you are.';
    if (!values.email.trim()) next.email = 'Enter your email address.';
    else if (!EMAIL.test(values.email.trim())) next.email = 'Enter an email like you@example.com.';
    if (!values.password) next.password = 'Enter your password.';
    else if (signup && values.password.length < 8) next.password = 'Use at least 8 characters.';
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      document.getElementById(`field-${first}`)?.focus();
      return;
    }
    if (signup) {
      dispatch({ type: 'CREATE_ACCOUNT', name: values.name });
    } else {
      // Prototype only: the email picks which demo caregiver you sign in as.
      const email = values.email.toLowerCase();
      dispatch({ type: 'SIGN_IN', userId: email.includes('ahmed') ? 'ahmed' : email.includes('emily') ? 'emily' : 'sarah' });
    }
    nav.reset('home');
  }

  const errorList = Object.entries(errors);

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
        {errorList.length > 0 && (
          <div className="error-summary" role="alert">
            <strong>Please fix {errorList.length === 1 ? 'one thing' : `${errorList.length} things`}:</strong>
            <ul>{errorList.map(([k, msg]) => (<li key={k}><a href={`#field-${k}`} onClick={(e) => { e.preventDefault(); document.getElementById(`field-${k}`)?.focus(); }}>{msg}</a></li>))}</ul>
          </div>
        )}
        {signup && <TextField id="field-name" label="Your name" autoComplete="name" value={values.name} onChange={set('name')} error={errors.name} />}
        <TextField id="field-email" label="Email address" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={values.email} onChange={set('email')} error={errors.email} />
        <TextField id="field-password" label="Password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} hint={signup ? 'At least 8 characters.' : undefined} value={values.password} onChange={set('password')} error={errors.password} />
        <Button type="submit">{signup ? 'Create account' : 'Sign in'}</Button>
      </form>

      <p className="auth__switch">
        {signup ? 'Already have an account? ' : 'New to CareTeam? '}
        <button type="button" className="link" onClick={() => nav.replace(signup ? 'signin' : 'signup')}>{signup ? 'Sign in' : 'Create account'}</button>
      </p>
      {!signup && (
        <p className="demo-tip">
          <strong>Prototype tip:</strong> any email and password works. Use an email containing “ahmed” or “emily” to see the app as them.
        </p>
      )}
    </div>
  );
}
