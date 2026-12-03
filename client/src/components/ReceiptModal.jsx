import { fmt, fmtDate } from '../constants.js';

export default function ReceiptModal({ txn, onClose }) {
  if (!txn) return null;
  const rows = [
    ['Status', txn.status],
    ['Amount', fmt(txn.amount)],
    ['Fee', fmt(txn.fee || 0)],
    ['Date', fmtDate(txn.createdAt)],
    ['Reference', txn.ref],
    ['From', txn.from || '—'],
    ['To', txn.to || '—'],
    ['Balance After', txn.balanceAfter !== undefined ? fmt(txn.balanceAfter) : '—'],
  ];
  const details = Object.entries(txn.details || {});
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{txn.title}</h3>
          <button className="icon-btn" onClick={onClose}>×</button>
        </div>
        {txn.note && <p className="muted">{txn.note}</p>}
        <table className="receipt-table">
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k}><td>{k}</td><td>{String(v)}</td></tr>
            ))}
            {details.map(([k, v]) => (
              <tr key={k}><td>{k}</td><td>{String(v)}</td></tr>
            ))}
          </tbody>
        </table>
        <button className="btn primary full" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
