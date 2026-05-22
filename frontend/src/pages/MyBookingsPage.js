import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingAPI } from '../utils/api';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';

const STATUS_LABELS = { PENDING: 'Pending', PAYMENT_INITIATED: 'Payment Pending', CONFIRMED: 'Confirmed', IN_SERVICE: 'In Service', COMPLETED: 'Completed', CANCELLED: 'Cancelled', NO_SHOW: 'No Show' };

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const navigate = useNavigate();

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await bookingAPI.getMyBookings({ ...(filter && { status: filter }) });
      setBookings(res.data.bookings || []);
    } catch { toast.error('Failed to load bookings'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchBookings(); }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      await bookingAPI.cancel(id, { reason: 'Client requested cancellation' });
      toast.success('Booking cancelled');
      fetchBookings();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to cancel'); }
  };

  return (
    <div>
      <Navbar />
      <div className="page">
        <div className="container" style={{ padding: '40px 24px' }}>
          <div className="flex-between" style={{ marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem' }}>My Bookings</h1>
              <p style={{ color: 'var(--text-secondary)' }}>Your appointment history at Rush Parlour</p>
            </div>
            <button className="btn btn-primary" onClick={() => navigate('/book')}>+ New Booking</button>
          </div>

          <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
            {['', 'CONFIRMED', 'PENDING', 'COMPLETED', 'CANCELLED'].map(s => (
              <button key={s} className={`btn btn-sm ${filter === s ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter(s)}>
                {s === '' ? 'All' : STATUS_LABELS[s]}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex-center" style={{ padding: '80px' }}><div className="spinner spinner-lg" /></div>
          ) : bookings.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>📅</div>
              <h3 style={{ marginBottom: '8px' }}>No bookings yet</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Book your first appointment!</p>
              <button className="btn btn-primary" onClick={() => navigate('/book')}>Book Now</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {bookings.map(b => (
                <div key={b.id} className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: '13px', color: 'var(--accent)' }}>{b.bookingNumber}</span>
                      <span className={`badge status-${b.status}`}>{STATUS_LABELS[b.status]}</span>
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: '600', marginBottom: '4px' }}>
                      {b.items?.map(i => i.serviceName).join(', ')}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      📅 {new Date(b.slot?.date).toLocaleDateString('en-IN')} at {b.slot?.startTime}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      📍 {b.parlour?.name}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--accent)', marginBottom: '4px' }}>₹{parseFloat(b.totalAmount).toLocaleString('en-IN')}</div>
                    {parseFloat(b.balanceDue) > 0 && <div style={{ fontSize: '12px', color: 'var(--warning)' }}>Balance: ₹{parseFloat(b.balanceDue).toFixed(2)}</div>}
                    {b.invoice && <div style={{ fontSize: '12px', color: 'var(--success)', marginTop: '4px' }}>Invoice: {b.invoice.invoiceNumber}</div>}
                    {['PENDING', 'CONFIRMED', 'PAYMENT_INITIATED'].includes(b.status) && (
                      <button className="btn btn-danger btn-sm" style={{ marginTop: '8px' }} onClick={() => handleCancel(b.id)}>Cancel</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
