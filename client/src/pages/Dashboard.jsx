import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { fmt, fmtDate } from '../constants.js';
import BalanceCard from '../components/BalanceCard.jsx';
import QuickActions from '../components/QuickActions.jsx';

export default function Dashboard({ user, go, openReceipt, refresh }) {
  const [recent, setRecent] = useState([]);
  useEffect(() => {
    api.dashboard().then((d) => { setRecent(d.recentTransactions || []); if (refresh) refresh(d.user); }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="dash-grid">
      <div>
        <BalanceCard user={user} />
        <QuickActions go={go} />
      </div>
      <section className="card">
        <div className="card-head">
          <h3>Recent Transactions</h3>
          <button className="link-btn" onClick={() => go('transactions')}>View all</button>
        </div>
        {recent.length === 0 && <p className="muted">No transactions yet. Add demo money to get started.</p>}
        {recent.map((t) => (
          <button key={t.id} className="txn-row" onClick={() => openReceipt(t)}>
            <span><strong>{t.title}</strong><small>{fmtDate(t.createdAt)} · {t.ref}</small></span>
            <span className={t.amount >= 0 ? 'amt credit' : 'amt debit'}>{t.amount >= 0 ? '+' : ''}{fmt(t.amount)}</span>
          </button>
        ))}
      </section>
    </div>
  );
}
