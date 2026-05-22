import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { bookingAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const STATUSES = ['', 'PENDING', 'PAYMENT_INITIATED', 'CONFIRMED', 'IN_SERVICE', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];
const STATUS_TRANSITIONS = { CONFIRMED: ['IN_SERVICE', 'NO_SHOW', 'CANCELLED'], IN_SERVICE: ['COMPLETED'] };

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await bookingAPI.getAll({ status: status || undefined, date: date || undefined, page, limit: 15 });
      setBookings(res.data.bookings || []);
      setPagination(res.data.pagination || {});
    } catch { toast.error('Failed to load bookings'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchBookings(); }, [status, date, page]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleStatusChange = async (id, newStatus, collectBalance = false) => {
    try {
      await bookingAPI.updateStatus(id, { status: newStatus, collectBalance });
      toast.success(`Booking ${newStatus.toLowerCase()}`);
      fetchBookings();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to update'); }
  };

  return (
    <AdminLayout title="Bookings Management">
      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div>
          <label className="form-label">Status</label>
          <select className="form-select" style={{ width: '180px' }} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label">Date</label>
          <input className="form-input" type="date" style={{ width: '180px' }} value={date} onChange={e => { setDate(e.target.value); setPage(1); }} />
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => { setStatus(''); setDate(''); setPage(1); }}>Clear</button>
      </div>

      {loading ? (
        <div className="flex-center" style={{ height: '200px' }}><div className="spinner spinner-lg" /></div>
      ) : (
        <>
          <div className="table-container" style={{ marginBottom: '20px' }}>
            <table>
              <thead><tr><th>ID</th><th>Client</th><th>Services</th><th>Date/Time</th><th>Stylist</th><th>Amount</th><th>Payment</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {bookings.length === 0 ? (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No bookings found</td></tr>
                ) : bookings.map(b => (
                  <tr key={b.id}>
                    <td style={{ fontFamily: 'monospace', fontSize: '11px', color: 'var(--accent)' }}>{b.bookingNumber}</td>
                    <td>
                      <div style={{ fontSize: '13px', fontWeight: '500' }}>{b.client?.name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{b.client?.phone}</div>
                    </td>
                    <td style={{ fontSize: '12px', maxWidth: '150px' }}>{b.items?.map(i => i.serviceName).join(', ')}</td>
                    <td style={{ fontSize: '12px' }}>{new Date(b.slot?.date).toLocaleDateString('en-IN')}<br />{b.slot?.startTime}</td>
                    <td style={{ fontSize: '12px' }}>{b.staff?.name || '—'}</td>
                    <td style={{ fontWeight: '700', fontSize: '13px' }}>₹{parseFloat(b.totalAmount).toLocaleString()}</td>
                    <td><span className={`badge ${b.payments?.[0]?.status === 'SUCCESS' ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '10px' }}>{b.payments?.[0]?.status || 'N/A'}</span></td>
                    <td><span className={`badge status-${b.status}`} style={{ fontSize: '10px' }}>{b.status}</span></td>
                    <td>
                      {(STATUS_TRANSITIONS[b.status] || []).map(next => (
                        <button key={next} className="btn btn-sm" style={{ marginBottom: '4px', display: 'block', width: '100%', fontSize: '10px', padding: '4px 8px', background: next === 'COMPLETED' ? 'rgba(16,185,129,0.15)' : next === 'IN_SERVICE' ? 'rgba(192,132,252,0.15)' : 'rgba(239,68,68,0.15)', color: next === 'COMPLETED' ? 'var(--success)' : next === 'IN_SERVICE' ? 'var(--accent)' : 'var(--error)', border: 'none' }}
                          onClick={() => handleStatusChange(b.id, next, next === 'COMPLETED' && parseFloat(b.balanceDue) > 0)}>
                          → {next}
                        </button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.pages > 1 && (
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
              <span style={{ alignSelf: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>Page {page} of {pagination.pages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === pagination.pages} onClick={() => setPage(p => p + 1)}>Next →</button>
            </div>
          )}
        </>
      )}
    </AdminLayout>
  );
}
