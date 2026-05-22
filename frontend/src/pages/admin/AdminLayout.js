import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/admin', icon: '📊', label: 'Dashboard' },
  { to: '/admin/bookings', icon: '📅', label: 'Bookings' },
  { to: '/admin/calendar', icon: '🗓️', label: 'Calendar' },
  { to: '/admin/services', icon: '✂️', label: 'Services' },
  { to: '/admin/staff', icon: '👥', label: 'Staff' },
  { to: '/admin/reports', icon: '📈', label: 'Reports' },
];

export default function AdminLayout({ children, title }) {
  const { pathname } = useLocation();
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
    navigate('/admin/login');
  };

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div style={{ marginBottom: '32px' }}>
          <div style={{ fontSize: '20px', fontFamily: 'var(--font-display)', color: 'var(--accent)', marginBottom: '4px' }}>💈 Rush Parlour</div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Admin Panel</div>
        </div>

        {admin && (
          <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '12px', marginBottom: '24px' }}>
            <div style={{ fontSize: '13px', fontWeight: '600', marginBottom: '2px' }}>{admin.name}</div>
            <div style={{ fontSize: '11px', color: 'var(--accent)' }}>{admin.role}</div>
          </div>
        )}

        <nav style={{ flex: 1 }}>
          {NAV.map(n => (
            <Link key={n.to} to={n.to} className={`nav-item ${pathname === n.to ? 'active' : ''}`}>
              <span>{n.icon}</span> {n.label}
            </Link>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
          <Link to="/" className="nav-item" style={{ marginBottom: '4px' }}><span>🏠</span> Client Site</Link>
          <button onClick={handleLogout} className="nav-item" style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left', color: 'var(--error)', cursor: 'pointer' }}>
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">
        {title && <h1 style={{ fontSize: '1.8rem', fontFamily: 'var(--font-display)', marginBottom: '24px' }}>{title}</h1>}
        {children}
      </main>
    </div>
  );
}
