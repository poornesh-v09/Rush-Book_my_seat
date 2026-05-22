import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { reportAPI } from '../../utils/api';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#c084fc', '#7c3aed', '#f59e0b', '#10b981', '#60a5fa', '#f87171'];

export default function AdminReports() {
  const [stats, setStats] = useState(null);
  const [revenue, setRevenue] = useState([]);
  const [staffReport, setStaffReport] = useState([]);
  const [bookingReport, setBookingReport] = useState({});
  const [period, setPeriod] = useState('week');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      reportAPI.getDashboard(),
      reportAPI.getRevenue({ period }),
      reportAPI.getStaff(),
      reportAPI.getBookings()
    ]).then(([s, r, st, b]) => {
      setStats(s.data.stats);
      setRevenue(r.data.report || []);
      setStaffReport(st.data.report || []);
      setBookingReport({ byStatus: b.data.byStatus || [], byMode: b.data.byPaymentMode || [] });
    }).catch(() => {}).finally(() => setLoading(false));
  }, [period]);

  if (loading) return <AdminLayout title="Reports & Analytics"><div className="flex-center" style={{ height: '300px' }}><div className="spinner spinner-lg" /></div></AdminLayout>;

  return (
    <AdminLayout title="Reports & Analytics">
      {/* Period filter */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '32px' }}>
        {['week', 'month', 'year'].map(p => (
          <button key={p} className={`btn btn-sm ${period === p ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setPeriod(p)} style={{ textTransform: 'capitalize' }}>{p}</button>
        ))}
      </div>

      {/* Stats row */}
      {stats && (
        <div className="grid-4" style={{ marginBottom: '32px' }}>
          {[
            { label: 'Total Revenue', value: `₹${(stats.totalRevenue || 0).toLocaleString('en-IN')}`, color: '#f59e0b' },
            { label: 'Month Revenue', value: `₹${(stats.monthRevenue || 0).toLocaleString('en-IN')}`, color: '#c084fc' },
            { label: 'Total Bookings', value: stats.totalBookings, color: '#60a5fa' },
            { label: 'Completed', value: stats.completedBookings, color: '#10b981' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-value" style={{ color: s.color, fontSize: '1.6rem' }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Revenue chart */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 style={{ marginBottom: '20px', fontSize: '15px' }}>Revenue Trend</h3>
        {revenue.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No revenue data for selected period</div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={revenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={d => d.split('-').slice(1).join('/')} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={v => `₹${v}`} />
              <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(192,132,252,0.3)', borderRadius: '8px', color: '#f1f5f9' }} formatter={(v) => [`₹${v.toLocaleString('en-IN')}`, 'Revenue']} />
              <Line type="monotone" dataKey="revenue" stroke="#c084fc" strokeWidth={2} dot={{ fill: '#c084fc', r: 4 }} />
              <Line type="monotone" dataKey="collected" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid-2">
        {/* Booking status pie */}
        <div className="card">
          <h3 style={{ marginBottom: '20px', fontSize: '15px' }}>Bookings by Status</h3>
          {bookingReport.byStatus?.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={bookingReport.byStatus} dataKey="_count" nameKey="status" cx="50%" cy="50%" outerRadius={80} label={({ status, _count }) => `${status}: ${_count}`} labelLine={false}>
                  {bookingReport.byStatus?.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(192,132,252,0.3)', borderRadius: '8px' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Staff performance */}
        <div className="card">
          <h3 style={{ marginBottom: '20px', fontSize: '15px' }}>Staff Performance</h3>
          {staffReport.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No staff data</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={staffReport}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(192,132,252,0.3)', borderRadius: '8px' }} />
                <Bar dataKey="totalBookings" fill="#c084fc" radius={[4, 4, 0, 0]} name="Bookings" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
