import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Navbar() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
    navigate('/');
  };

  return (
    <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, z: 1000, background: 'rgba(13,13,26,0.9)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--border)', padding: '0 24px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 999 }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
        <span style={{ fontSize: '20px' }}>💈</span>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: 'var(--text-primary)', fontWeight: '700' }}>Rush Parlour</span>
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {isAuthenticated ? (
          <>
            <Link to="/my-bookings" className={`btn btn-ghost btn-sm ${pathname === '/my-bookings' ? '' : ''}`}>My Bookings</Link>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/book')}>Book Now</button>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout} style={{ color: 'var(--text-muted)' }}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn btn-secondary btn-sm">Login</Link>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/login')}>Book Appointment</button>
          </>
        )}
      </div>
    </nav>
  );
}
