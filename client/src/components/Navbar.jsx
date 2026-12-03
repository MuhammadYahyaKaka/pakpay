export default function Navbar({ user, page, go, onLogout }) {
  const links = [
    ['dashboard', 'Home'],
    ['transactions', 'Transactions'],
    ['profile', 'Profile'],
  ];
  return (
    <header className="navbar">
      <button className="brand" onClick={() => go('dashboard')}>
        <span className="brand-mark">P</span> PakPay
      </button>
      <nav className="nav-links">
        {links.map(([key, label]) => (
          <button key={key} className={page === key ? 'nav-btn active' : 'nav-btn'} onClick={() => go(key)}>{label}</button>
        ))}
        {user?.isAdmin && (
          <button className={page === 'admin' ? 'nav-btn active' : 'nav-btn'} onClick={() => go('admin')}>Admin</button>
        )}
        <button className="nav-btn logout" onClick={onLogout}>Logout</button>
      </nav>
    </header>
  );
}
