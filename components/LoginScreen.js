import { useState } from 'react';
import { DEMO_PASSWORDS, USERS } from '@/lib/demo-data.js';
import { apiRequest } from '@/lib/api-client.js';
import { Button } from './ui.js';

// Email and password sign-in, with the three demo accounts listed so a
// reviewer can fill them in with one click.
export default function LoginScreen({ initialEmail = '', onSignedIn }) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { user } = await apiRequest('/api/session', { method: 'POST', body: JSON.stringify({ email, password }) });
      onSignedIn(user);
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  };

  const fill = (user) => { setEmail(user.email); setPassword(DEMO_PASSWORDS[user.id]); setError(''); };

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="brand login-brand">
          <span className="brand-mark" aria-hidden="true">◐</span>
          <span>porchlight</span>
        </div>
        <h1 id="login-title">Sign in</h1>
        <p className="subhead">Sign in to see your deals.</p>

        <form className="login-form" onSubmit={submit}>
          <label>Email<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required autoFocus /></label>
          <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <Button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
        </form>

        <div className="login-demo">
          <div className="workspace-label">Demo accounts</div>
          {USERS.map((user) => (
            <button type="button" className="login-demo-row" key={user.id} onClick={() => fill(user)}>
              <span className="mini-avatar">{user.initials}</span>
              <span><strong>{user.name} · {user.role}</strong><small>{user.email} / {DEMO_PASSWORDS[user.id]}</small></span>
              <span className="login-demo-use">Fill</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
