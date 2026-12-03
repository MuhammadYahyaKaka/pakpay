// App.jsx is just routing + shared state. Each screen has its own file in pages/.
import { useCallback, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';
import Navbar from './components/Navbar.jsx';
import ReceiptModal from './components/ReceiptModal.jsx';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import SendMoney from './pages/SendMoney.jsx';
import MobileLoad from './pages/MobileLoad.jsx';
import BillPayment from './pages/BillPayment.jsx';
import BankTransfer from './pages/BankTransfer.jsx';
import AddMoney from './pages/AddMoney.jsx';
import Transactions from './pages/Transactions.jsx';
import Profile from './pages/Profile.jsx';
import Admin from './pages/Admin.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (knownUser) => {
    if (knownUser) { setUser(knownUser); return knownUser; }
    try { const d = await api.me(); setUser(d.user); return d.user; } catch { return null; }
  }, []);

  useEffect(() => {
    (async () => {
      if (getToken()) await refresh();
      setLoading(false);
    })();
  }, [refresh]);

  function onAuth(u) { setUser(u); setPage('dashboard'); }
  function onLogout() { setToken(null); setUser(null); setPage('dashboard'); }
  const go = (p) => setPage(p);
  const openReceipt = (t) => setReceipt(t);

  if (loading) return <div className="center-msg">Loading PakPay…</div>;
  if (!user) return <Auth onAuth={onAuth} />;

  // going to /admin directly opens the admin view
  const isAdminRoute = typeof window !== 'undefined' && window.location.pathname === '/admin';
  const effectivePage = isAdminRoute ? 'admin' : page;

  return (
    <div className="app">
      <Navbar user={user} page={effectivePage} go={go} onLogout={onLogout} />
      <main className="container">
        {effectivePage === 'dashboard' && <Dashboard user={user} go={go} openReceipt={openReceipt} refresh={refresh} />}
        {effectivePage === 'send' && <SendMoney refresh={refresh} openReceipt={openReceipt} />}
        {effectivePage === 'add' && <AddMoney refresh={refresh} openReceipt={openReceipt} />}
        {effectivePage === 'load' && <MobileLoad refresh={refresh} openReceipt={openReceipt} />}
        {effectivePage === 'bill' && <BillPayment refresh={refresh} openReceipt={openReceipt} />}
        {effectivePage === 'bank' && <BankTransfer refresh={refresh} openReceipt={openReceipt} />}
        {effectivePage === 'transactions' && <Transactions openReceipt={openReceipt} />}
        {effectivePage === 'profile' && <Profile user={user} />}
        {effectivePage === 'admin' && (user.isAdmin
          ? <Admin user={user} openReceipt={openReceipt} />
          : <section className="card"><h3>Admin</h3><p className="error">Admin access only.</p></section>)}
      </main>
      <footer className="footer">PakPay is a demo/prototype wallet. No real money, no real bank or mobile-network connection.</footer>
      <ReceiptModal txn={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}
