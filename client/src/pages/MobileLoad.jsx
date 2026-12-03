import { useState } from 'react';
import { api } from '../api.js';
import { OPERATORS, LOAD_PACKAGES } from '../constants.js';

export default function MobileLoad({ refresh, openReceipt }) {
  const [form, setForm] = useState({ operator: 'Jazz', mobile: '', amount: '', packageName: 'Easy Load' });
  const [msg, setMsg] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function pickPackage(p) { setForm({ ...form, amount: String(p.amount), packageName: p.name }); }

  async function submit(e) {
    e.preventDefault(); setMsg(''); setError(''); setBusy(true);
    try {
      const data = await api.mobileLoad({ ...form, amount: Number(form.amount) });
      setMsg(data.message);
      if (refresh) await refresh();
      if (openReceipt && data.transaction) openReceipt(data.transaction);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <section className="card narrow">
      <h3>Mobile Load</h3>
      <p className="muted">Demo service: your PakPay balance is deducted for real (in the app database), but the mobile load itself is a mock record — no real load is sent.</p>
      <form onSubmit={submit} className="form">
        <label>Operator
          <select value={form.operator} onChange={set('operator')}>
            {OPERATORS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
        <label>Mobile Number<input value={form.mobile} onChange={set('mobile')} placeholder="03XXXXXXXXX" required /></label>
        <label>Packages
          <div className="chip-row">
            {LOAD_PACKAGES.map((p) => (
              <button type="button" key={p.name} className={form.packageName === p.name ? 'chip active' : 'chip'} onClick={() => pickPackage(p)}>{p.name}</button>
            ))}
          </div>
        </label>
        <label>Amount (Rs)<input type="number" min="1" value={form.amount} onChange={set('amount')} required /></label>
        {error && <p className="error">{error}</p>}
        {msg && <p className="success">{msg}</p>}
        <button className="btn primary full" disabled={busy}>{busy ? 'Processing…' : 'Load Now'}</button>
      </form>
    </section>
  );
}
