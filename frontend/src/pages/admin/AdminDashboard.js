import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { reportAPI, bookingAPI } from '../../utils/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      reportAPI.getDashboard(),
      bookingAPI.getAll({ limit: 8 })
    ]).then(([s, b]) => {
      setStats(s.data.stats);
      setRecentBookings(b.data.bookings || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const STAT_CARDS = stats ? [
    { icon: '📅', label: "Today's Bookings", value: stats.todayBookings, color: '#c084fc' },
    { icon: '✅', label: 'Confirmed Today', value: stats.confirmedToday, color: '#10b981' },
    { icon: '💰', label: 'Month Revenue', value: `₹${(stats.monthRevenue || 0).toLocaleString('en-IN')}`, color: '#f59e0b' },
    { icon: '📊', label: 'Total Bookings', value: stats.totalBookings, color: '#60a5fa' },
    { icon: '⏳', label: 'Pending', value: stats.pendingBookings, color: '#fbbf24' },
    { icon: '🏆', label: 'Completed', value: stats.completedBookings, color: '#34d399' },
  ] : [];

  if (loading) return <AdminLayout title="Dashboard"><div className="flex-center" style={{ height: '300px' }}><div className="spinner spinner-lg" /></div></AdminLayout>;

  return (
    <AdminLayout title="Dashboard">
      <div className="grid-3" style={{ marginBottom: '32px' }}>
        {STAT_CARDS.map(s => (
          <div key={s.label} className="stat-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
              <div className="stat-icon" style={{ background: `${s.color}20` }}>{s.icon}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '20px', fontSize: '16px' }}>Recent Bookings</h3>
        {recentBookings.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>No bookings yet</div>
        ) : (
          <div className="table-container">
            <table>
              <thead><tr><th>Booking ID</th><th>Client</th><th>Services</th><th>Date/Time</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {recentBookings.map(b => (
                  <tr key={b.id}>
                    <td style={{ fontFamily: 'monospace', color: 'var(--accent)', fontSize: '12px' }}>{b.bookingNumber}</td>
                    <td>
                      <div style={{ fontWeight: '500' }}>{b.client?.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{b.client?.phone}</div>
                    </td>
                    <td style={{ fontSize: '13px' }}>{b.items?.map(i => i.serviceName).join(', ')}</td>
                    <td style={{ fontSize: '13px' }}>
                      {new Date(b.slot?.date).toLocaleDateString('en-IN')}<br />
                      <span style={{ color: 'var(--text-muted)' }}>{b.slot?.startTime}</span>
                    </td>
                    <td style={{ fontWeight: '700', color: 'var(--accent)' }}>₹{parseFloat(b.totalAmount).toLocaleString('en-IN')}</td>
                    <td><span className={`badge status-${b.status}`}>{b.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
