import { useState } from 'react';
import { api, setToken } from '../api.js';

export default function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', mobile: '', password: '', pin: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const data = mode === 'login'
        ? await api.login({ mobile: form.mobile, password: form.password })
        : await api.register(form);
      setToken(data.token);
      onAuth(data.user);
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="brand big"><span className="brand-mark">P</span> PakPay</div>
        <p className="muted">Digital wallet demo — send money, load, bills and more. No real money is involved.</p>
        <div className="tabs">
          <button className={mode === 'login' ? 'tab active' : 'tab'} onClick={() => setMode('login')}>Login</button>
          <button className={mode === 'register' ? 'tab active' : 'tab'} onClick={() => setMode('register')}>Register</button>
        </div>
        <form onSubmit={submit} className="form">
          {mode === 'register' && (
            <label>Full Name<input value={form.name} onChange={set('name')} placeholder="e.g. Ahmed Khan" required /></label>
          )}
          <label>Mobile Number<input value={form.mobile} onChange={set('mobile')} placeholder="03XXXXXXXXX" inputMode="numeric" required /></label>
          <label>Password<input type="password" value={form.password} onChange={set('password')} placeholder="Minimum 6 characters" required /></label>
          {mode === 'register' && (
            <label>4-Digit Transaction PIN<input value={form.pin} onChange={set('pin')} placeholder="e.g. 1234" inputMode="numeric" maxLength="4" required />
              <small className="muted">This PIN is asked every time you send money. The first registered user becomes Admin.</small>
            </label>
          )}
          {error && <p className="error">{error}</p>}
          <button className="btn primary full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create Account'}</button>
        </form>
      </div>
    </div>
  );
}
