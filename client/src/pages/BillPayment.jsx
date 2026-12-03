import { useState } from 'react';
import { api } from '../api.js';
import { BILL_COMPANIES } from '../constants.js';

export default function BillPayment({ refresh, openReceipt }) {
  const [form, setForm] = useState({ company: BILL_COMPANIES[0], consumerNumber: '', amount: '' });
  const [msg, setMsg] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setMsg(''); setError(''); setBusy(true);
    try {
      const data = await api.billPay({ ...form, amount: Number(form.amount) });
      setMsg(data.message);
      if (refresh) await refresh();
      if (openReceipt && data.transaction) openReceipt(data.transaction);
      setForm({ ...form, consumerNumber: '', amount: '' });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <section className="card narrow">
      <h3>Bill Payment</h3>
      <p className="muted">Demo service: balance is deducted in the app, but the bill payment itself is a mock record — no real bill is paid.</p>
      <form onSubmit={submit} className="form">
        <label>Company
          <select value={form.company} onChange={set('company')}>
            {BILL_COMPANIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Consumer / Reference Number<input value={form.consumerNumber} onChange={set('consumerNumber')} placeholder="e.g. 12345678901234" required /></label>
        <label>Amount (Rs)<input type="number" min="1" value={form.amount} onChange={set('amount')} placeholder="e.g. 500" required /></label>
        {error && <p className="error">{error}</p>}
        {msg && <p className="success">{msg}</p>}
        <button className="btn primary full" disabled={busy}>{busy ? 'Paying…' : 'Pay Bill'}</button>
      </form>
    </section>
  );
}
