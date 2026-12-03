import { useState } from 'react';
import { api } from '../api.js';

export default function AddMoney({ refresh, openReceipt }) {
  const [amount, setAmount] = useState('');
  const [msg, setMsg] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setMsg(''); setError(''); setBusy(true);
    try {
      const data = await api.addMoney({ amount: Number(amount) });
      setMsg(data.message);
      if (refresh) await refresh();
      if (openReceipt && data.transaction) openReceipt(data.transaction);
      setAmount('');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <section className="card narrow">
      <h3>Add Money — Demo Cash In</h3>
      <p className="error" style={{ background: '#fff7e0', color: '#7a5b00' }}>
        DEMO ONLY: This adds pretend money to your wallet so you can test PakPay. No real money is deposited or involved.
      </p>
      <form onSubmit={submit} className="form">
        <label>Amount (Rs)<input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 10000" required /></label>
        <div className="chip-row">
          {[500, 1000, 5000, 10000].map((v) => (
            <button type="button" key={v} className={amount === String(v) ? 'chip active' : 'chip'} onClick={() => setAmount(String(v))}>Rs {v.toLocaleString()}</button>
          ))}
        </div>
        {error && <p className="error">{error}</p>}
        {msg && <p className="success">{msg}</p>}
        <button className="btn primary full" disabled={busy}>{busy ? 'Adding…' : 'Add Demo Money'}</button>
      </form>
    </section>
  );
}
