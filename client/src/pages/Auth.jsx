import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import WindowPanel from '../components/ui/WindowPanel';
import { useAuthStore } from '../store/useAuthStore';

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', email: '', identifier: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const user = useAuthStore((s) => s.user);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);

  // Once logged in, the store has a user and we move on automatically
  if (user) return <Navigate to={user.avatar ? '/play' : '/avatar'} replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await login({ identifier: form.identifier, password: form.password });
      } else {
        await register({ username: form.username, email: form.email, password: form.password });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <WindowPanel title={mode === 'login' ? 'Welcome back!' : 'Join the island'}>
        <div className="tabs">
          <button
            type="button"
            className={mode === 'login' ? 'btn' : 'btn secondary'}
            onClick={() => { setMode('login'); setError(''); }}
          >
            Log in
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'btn' : 'btn secondary'}
            onClick={() => { setMode('register'); setError(''); }}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={submit}>
          {mode === 'register' ? (
            <>
              <label className="field">
                Name (3 to 16 letters, numbers, or _)
                <input value={form.username} onChange={set('username')} maxLength={16} required />
              </label>
              <label className="field">
                Email
                <input type="email" value={form.email} onChange={set('email')} required />
              </label>
            </>
          ) : (
            <label className="field">
              Name or email
              <input value={form.identifier} onChange={set('identifier')} required />
            </label>
          )}

          <label className="field">
            Password {mode === 'register' && '(at least 8 characters)'}
            <input type="password" value={form.password} onChange={set('password')} required />
          </label>

          {error && <div className="error">{error}</div>}

          <button className="btn wide" disabled={busy}>
            {busy ? 'One moment...' : mode === 'login' ? 'Log in' : 'Create my account'}
          </button>
        </form>
      </WindowPanel>
    </div>
  );
}