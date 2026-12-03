const ACTIONS = [
  ['send', 'Send Money', 'To any PakPay user'],
  ['add', 'Add Money', 'Demo cash in'],
  ['load', 'Mobile Load', 'Jazz, Zong, Telenor, Ufone'],
  ['bill', 'Bill Payment', 'Electric, gas, internet'],
  ['bank', 'Bank Transfer', 'Mock external transfer'],
  ['transactions', 'History', 'All transactions'],
];

export default function QuickActions({ go }) {
  return (
    <section className="quick-grid">
      {ACTIONS.map(([key, title, sub]) => (
        <button key={key} className="quick-card" onClick={() => go(key)}>
          <strong>{title}</strong>
          <span>{sub}</span>
        </button>
      ))}
    </section>
  );
}
