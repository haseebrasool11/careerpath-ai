import { FormEvent, useState } from 'react';
import { Compass, Info } from 'lucide-react';
import { api, setToken } from '../api';
import { Button, Card, ErrorBox, Field, inputCls } from '../components/ui';
import type { Page, User } from '../types';

export default function Auth({
  mode, navigate, onAuth,
}: {
  mode: 'login' | 'register' | 'forgot';
  navigate: (p: Page) => void;
  onAuth: (u: User) => void;
}) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    if (mode === 'forgot') {
      setNotice('Password reset by email is not enabled in this version. Please contact your administrator, or register with a new account if you cannot sign in.');
      return;
    }
    if (!email.includes('@')) { setError('Please enter a valid email address.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (mode === 'register' && fullName.trim().length < 2) { setError('Please enter your full name.'); return; }
    setBusy(true);
    try {
      const res = mode === 'register'
        ? await api.register(email.trim(), password, fullName.trim())
        : await api.login(email.trim(), password);
      setToken(res.access_token);
      onAuth(res.user);
      navigate(mode === 'register' ? 'onboarding' : 'dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const titles = {
    login: 'Welcome back',
    register: 'Create your account',
    forgot: 'Forgot your password?',
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="mb-6 flex items-center justify-center gap-2 text-xl font-bold text-slate-900">
        <Compass className="h-6 w-6 text-brand-600" /> CareerPath AI
      </div>
      <Card>
        <h1 className="text-2xl font-bold text-slate-900">{titles[mode]}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {mode === 'register' && 'Start discovering career paths matched to you.'}
          {mode === 'login' && 'Sign in to continue your career journey.'}
          {mode === 'forgot' && 'Enter your account email to request a reset.'}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {error && <ErrorBox message={error} />}
          {notice && (
            <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-800">
              <Info className="mt-0.5 h-5 w-5 shrink-0" /><p>{notice}</p>
            </div>
          )}
          {mode === 'register' && (
            <Field label="Full name">
              <input className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" autoComplete="name" />
            </Field>
          )}
          <Field label="Email">
            <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
          </Field>
          {mode !== 'forgot' && (
            <Field label="Password">
              <input className={inputCls} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
            </Field>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'register' ? 'Create Account' : mode === 'login' ? 'Sign In' : 'Request Reset'}
          </Button>
        </form>
        <div className="mt-6 space-y-2 text-center text-sm text-slate-500">
          {mode === 'login' && (
            <>
              <button className="text-brand-600 hover:underline" onClick={() => navigate('forgot')}>Forgot password?</button>
              <p>New here? <button className="font-medium text-brand-600 hover:underline" onClick={() => navigate('register')}>Create an account</button></p>
            </>
          )}
          {mode === 'register' && (
            <p>Already have an account? <button className="font-medium text-brand-600 hover:underline" onClick={() => navigate('login')}>Sign in</button></p>
          )}
          {mode === 'forgot' && (
            <p>Remembered it? <button className="font-medium text-brand-600 hover:underline" onClick={() => navigate('login')}>Back to sign in</button></p>
          )}
        </div>
      </Card>
    </div>
  );
}
