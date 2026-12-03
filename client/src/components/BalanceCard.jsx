import { fmt } from '../constants.js';

export default function BalanceCard({ user }) {
  if (!user) return null;
  return (
    <section className="balance-card">
      <div>
        <p className="muted-light">Available Balance</p>
        <h1>{fmt(user.balance)}</h1>
        <p className="muted-light">{user.name} · {user.mobile}</p>
      </div>
      <div className="account-box">
        <span>Account Number</span>
        <strong>{user.accountNumber}</strong>
      </div>
    </section>
  );
}
