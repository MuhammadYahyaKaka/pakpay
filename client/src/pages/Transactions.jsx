import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { TXN_TYPES, fmt, fmtDate } from '../constants.js';

export default function Transactions({ openReceipt }) {
  const [type, setType] = useState('all');
  const [txns, setTxns] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.transactions(type).then((d) => setTxns(d.transactions || [])).catch((e) => setError(e.message));
  }, [type]);

  return (
    <section className="card">
      <div className="card-head">
        <h3>Transaction History</h3>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          {TXN_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      {txns.length === 0 && <p className="muted">No transactions found for this filter.</p>}
      {txns.map((t) => (
        <button key={t.id} className="txn-row" onClick={() => openReceipt(t)}>
          <span><strong>{t.title}</strong><small>{fmtDate(t.createdAt)} · {t.ref} · {t.status}</small></span>
          <span className={t.amount >= 0 ? 'amt credit' : 'amt debit'}>{t.amount >= 0 ? '+' : ''}{fmt(t.amount)}</span>
        </button>
      ))}
      <p className="muted">Tap any transaction to see its full receipt.</p>
    </section>
  );
}
