import { useState } from 'react';
import { api } from '../api.js';

export default function SendMoney({ refresh, openReceipt }) {
  const [form, setForm] = useState({ toMobile: '', amount: '', pin: '', note: '' });
  const [msg, setMsg] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setMsg(''); setError(''); setBusy(true);
    try {
      const data = await api.sendMoney({ ...form, amount: Number(form.amount) });
      setMsg(data.message + (data.fee ? ` Fee charged: Rs ${data.fee}.` : ' No fee charged.'));
      if (refresh) await refresh();
      if (openReceipt && data.transaction) openReceipt(data.transaction);
      setForm({ toMobile: '', amount: '', pin: '', note: '' });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <section className="card narrow">
      <h3>Send Money</h3>
      <p className="muted">Send to another PakPay user by mobile number. Your 4-digit PIN is required. Daily limit and fee are set by Admin.</p>
      <form onSubmit={submit} className="form">
        <label>Receiver Mobile Number<input value={form.toMobile} onChange={set('toMobile')} placeholder="03XXXXXXXXX" required /></label>
        <label>Amount (Rs)<input type="number" min="1" value={form.amount} onChange={set('amount')} placeholder="e.g. 2500" required /></label>
        <label>Note (optional)<input value={form.note} onChange={set('note')} placeholder="e.g. Lunch payment" /></label>
        <label>Transaction PIN<input value={form.pin} onChange={set('pin')} placeholder="4-digit PIN" inputMode="numeric" maxLength="4" required /></label>
        {error && <p className="error">{error}</p>}
        {msg && <p className="success">{msg}</p>}
        <button className="btn primary full" disabled={busy}>{busy ? 'Sending…' : 'Send Money'}</button>
      </form>
    </section>
  );
}
