import { useState } from 'react';
import { api } from '../api.js';
import { fmt } from '../constants.js';

export default function Profile({ user }) {
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pin, setPin] = useState({ currentPin: '', newPin: '' });
  const [msg, setMsg] = useState(''); const [error, setError] = useState('');

  async function changePassword(e) {
    e.preventDefault(); setMsg(''); setError('');
    try { const d = await api.changePassword(pw); setMsg(d.message); setPw({ currentPassword: '', newPassword: '' }); }
    catch (err) { setError(err.message); }
  }
  async function changePin(e) {
    e.preventDefault(); setMsg(''); setError('');
    try { const d = await api.changePin(pin); setMsg(d.message); setPin({ currentPin: '', newPin: '' }); }
    catch (err) { setError(err.message); }
  }

  return (
    <div className="grid-2">
      <section className="card">
        <h3>My Profile</h3>
        <table className="receipt-table"><tbody>
          <tr><td>Name</td><td>{user.name}</td></tr>
          <tr><td>Mobile</td><td>{user.mobile}</td></tr>
          <tr><td>Account Number</td><td>{user.accountNumber}</td></tr>
          <tr><td>Balance</td><td>{fmt(user.balance)}</td></tr>
          <tr><td>Role</td><td>{user.isAdmin ? 'Admin' : 'Customer'}</td></tr>
        </tbody></table>
        {msg && <p className="success">{msg}</p>}
        {error && <p className="error">{error}</p>}
      </section>
      <section className="card">
        <h3>Change Password</h3>
        <form onSubmit={changePassword} className="form">
          <label>Current Password<input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required /></label>
          <label>New Password<input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required /></label>
          <button className="btn primary full">Change Password</button>
        </form>
        <h3 style={{ marginTop: 24 }}>Change Transaction PIN</h3>
        <form onSubmit={changePin} className="form">
          <label>Current PIN<input value={pin.currentPin} onChange={(e) => setPin({ ...pin, currentPin: e.target.value })} maxLength="4" inputMode="numeric" required /></label>
          <label>New PIN<input value={pin.newPin} onChange={(e) => setPin({ ...pin, newPin: e.target.value })} maxLength="4" inputMode="numeric" required /></label>
          <button className="btn primary full">Change PIN</button>
        </form>
      </section>
    </div>
  );
}
