import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { fmt, fmtDate } from '../constants.js';

export default function Admin({ user, openReceipt }) {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [txns, setTxns] = useState([]);
  const [settings, setSettings] = useState({ transferFeePercent: 0, dailySendLimit: 50000 });
  const [adjust, setAdjust] = useState({}); // userId -> {amount, reason}
  const [msg, setMsg] = useState(''); const [error, setError] = useState('');

  async function load() {
    try {
      const [s, u, t] = await Promise.all([api.adminStats(), api.adminUsers(), api.adminTransactions()]);
      setStats(s); setUsers(u.users); setTxns(t.transactions); setSettings(s.settings);
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { load(); }, []);

  async function toggleBlock(u) {
    setMsg(''); setError('');
    try { const d = await api.adminBlock(u.id, !u.blocked); setMsg(d.message); load(); } catch (e) { setError(e.message); }
  }
  async function doAdjust(u) {
    const a = adjust[u.id] || {};
    if (!a.amount) return;
    setMsg(''); setError('');
    try { const d = await api.adminAdjust(u.id, { amount: Number(a.amount), reason: a.reason || 'Admin adjustment' }); setMsg(d.message); load(); } catch (e) { setError(e.message); }
  }
  async function saveSettings(e) {
    e.preventDefault(); setMsg(''); setError('');
    try { const d = await api.adminSaveSettings(settings); setMsg(d.message); setSettings(d.settings); load(); } catch (e) { setError(e.message); }
  }

  if (error && !stats) return <section className="card"><h3>Admin</h3><p className="error">{error}</p></section>;

  return (
    <div>
      <section className="card">
        <h3>Admin Dashboard</h3>
        <p className="muted">Logged in as admin: {user.name} ({user.mobile}). This page is only for the first registered user (admin). Normal users get 403 from these APIs.</p>
        {msg && <p className="success">{msg}</p>}
        {error && <p className="error">{error}</p>}
        {stats && (
          <div className="stat-grid">
            <div className="stat"><span>Total Users</span><strong>{stats.totalUsers}</strong></div>
            <div className="stat"><span>Total Balance Held</span><strong>{fmt(stats.totalBalanceHeld)}</strong></div>
            <div className="stat"><span>Total Transactions</span><strong>{stats.totalTransactions}</strong></div>
            <div className="stat"><span>Total Volume</span><strong>{fmt(stats.totalVolume)}</strong></div>
            <div className="stat"><span>Blocked Users</span><strong>{stats.blockedUsers}</strong></div>
          </div>
        )}
      </section>

      <section className="card">
        <h3>Settings (enforced by server on Send Money)</h3>
        <form onSubmit={saveSettings} className="form inline-form">
          <label>Transfer Fee %<input type="number" step="0.1" min="0" max="100" value={settings.transferFeePercent} onChange={(e) => setSettings({ ...settings, transferFeePercent: e.target.value })} /></label>
          <label>Daily Send Limit (Rs)<input type="number" min="0" value={settings.dailySendLimit} onChange={(e) => setSettings({ ...settings, dailySendLimit: e.target.value })} /></label>
          <button className="btn primary">Save Settings</button>
        </form>
      </section>

      <section className="card">
        <h3>All Users</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Name</th><th>Mobile</th><th>Account</th><th>Balance</th><th>Status</th><th>Adjust Balance</th><th>Action</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}{u.isAdmin ? ' (Admin)' : ''}</td>
                  <td>{u.mobile}</td>
                  <td>{u.accountNumber}</td>
                  <td>{fmt(u.balance)}</td>
                  <td>{u.blocked ? 'Blocked' : 'Active'}</td>
                  <td>
                    <div className="adjust-box">
                      <input type="number" placeholder="+/- Rs" value={(adjust[u.id] || {}).amount || ''} onChange={(e) => setAdjust({ ...adjust, [u.id]: { ...(adjust[u.id] || {}), amount: e.target.value } })} />
                      <input type="text" placeholder="Reason" value={(adjust[u.id] || {}).reason || ''} onChange={(e) => setAdjust({ ...adjust, [u.id]: { ...(adjust[u.id] || {}), reason: e.target.value } })} />
                      <button className="btn small" onClick={() => doAdjust(u)}>Apply</button>
                    </div>
                  </td>
                  <td>{!u.isAdmin && <button className="btn small danger" onClick={() => toggleBlock(u)}>{u.blocked ? 'Unblock' : 'Block'}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h3>All Transactions</h3>
        {txns.slice(0, 50).map((t) => (
          <button key={t.id} className="txn-row" onClick={() => openReceipt(t)}>
            <span><strong>{t.title}</strong><small>{fmtDate(t.createdAt)} · {t.ref} · user {t.userId}</small></span>
            <span className={t.amount >= 0 ? 'amt credit' : 'amt debit'}>{t.amount >= 0 ? '+' : ''}{fmt(t.amount)}</span>
          </button>
        ))}
        {txns.length === 0 && <p className="muted">No transactions yet.</p>}
      </section>
    </div>
  );
}
