import { useState } from 'react';
import { api } from '../api.js';
import { BANKS } from '../constants.js';

export default function BankTransfer({ refresh, openReceipt }) {
  const [form, setForm] = useState({ bank: BANKS[0], accountNumber: '', accountTitle: '', amount: '' });
  const [msg, setMsg] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setMsg(''); setError(''); setBusy(true);
    try {
      const data = await api.bankTransfer({ ...form, amount: Number(form.amount) });
      setMsg(data.message);
      if (refresh) await refresh();
      if (openReceipt && data.transaction) openReceipt(data.transaction);
      setForm({ ...form, accountNumber: '', accountTitle: '', amount: '' });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <section className="card narrow">
      <h3>Bank Transfer</h3>
      <p className="error" style={{ background: '#fff7e0', color: '#7a5b00' }}>
        MOCK / DEMO: PakPay is not connected to any real bank. The amount is deducted from your PakPay wallet in this app only — no real money reaches the bank account.
      </p>
      <form onSubmit={submit} className="form">
        <label>Bank
          <select value={form.bank} onChange={set('bank')}>
            {BANKS.map((b) => <option key={b}>{b}</option>)}
          </select>
        </label>
        <label>Account Number / IBAN<input value={form.accountNumber} onChange={set('accountNumber')} placeholder="e.g. PK36MEZN0001234567890123" required /></label>
        <label>Account Title (optional)<input value={form.accountTitle} onChange={set('accountTitle')} placeholder="e.g. Ahmed Khan" /></label>
        <label>Amount (Rs)<input type="number" min="1" value={form.amount} onChange={set('amount')} required /></label>
        {error && <p className="error">{error}</p>}
        {msg && <p className="success">{msg}</p>}
        <button className="btn primary full" disabled={busy}>{busy ? 'Processing…' : 'Transfer (Mock)'}</button>
      </form>
    </section>
  );
}
