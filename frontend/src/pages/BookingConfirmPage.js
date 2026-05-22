import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { bookingAPI } from '../utils/api';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';

export default function BookingConfirmPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const bookingId = searchParams.get('bookingId');
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (bookingId) {
      bookingAPI.getById(bookingId)
        .then(r => setBooking(r.data.booking))
        .catch(() => toast.error('Booking not found'))
        .finally(() => setLoading(false));
    } else { setLoading(false); }
  }, [bookingId]);

  const statusColors = { CONFIRMED: 'var(--success)', PENDING: 'var(--warning)', PAYMENT_INITIATED: 'var(--warning)', CANCELLED: 'var(--error)' };

  if (loading) return <div className="loading-screen"><div className="spinner spinner-lg" /></div>;

  if (!booking) return (
    <div><Navbar />
      <div className="page flex-center" style={{ flexDirection: 'column', gap: '16px' }}>
        <div style={{ fontSize: '48px' }}>😕</div>
        <h2>Booking not found</h2>
        <button className="btn btn-primary" onClick={() => navigate('/my-bookings')}>My Bookings</button>
      </div>
    </div>
  );

  return (
    <div>
      <Navbar />
      <div className="page">
        <div className="container" style={{ maxWidth: '560px', padding: '40px 24px' }}>
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '56px', marginBottom: '12px' }}>{booking.status === 'CONFIRMED' ? '🎉' : booking.status === 'PENDING' ? '⏳' : '📋'}</div>
            <h1 style={{ fontSize: '24px', fontFamily: 'var(--font-display)', marginBottom: '8px' }}>
              {booking.status === 'CONFIRMED' ? 'Booking Confirmed!' : 'Booking Created'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
              {booking.status === 'CONFIRMED' ? 'We look forward to seeing you!' : 'Complete payment to confirm your slot'}
            </p>
            <div style={{ display: 'inline-flex', padding: '6px 20px', borderRadius: '100px', background: 'rgba(0,0,0,0.2)', border: `1px solid ${statusColors[booking.status]}`, color: statusColors[booking.status], fontWeight: '700', marginBottom: '28px' }}>
              {booking.status}
            </div>

            <div style={{ textAlign: 'left', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '20px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '14px' }}><span style={{ color: 'var(--text-secondary)' }}>Booking ID</span><span style={{ fontFamily: 'monospace', color: 'var(--accent)' }}>{booking.bookingNumber}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '14px' }}><span style={{ color: 'var(--text-secondary)' }}>Date</span><span>{new Date(booking.slot?.date).toLocaleDateString('en-IN')}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '14px' }}><span style={{ color: 'var(--text-secondary)' }}>Time</span><span>{booking.slot?.startTime}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '14px' }}><span style={{ color: 'var(--text-secondary)' }}>Services</span><span style={{ textAlign: 'right', maxWidth: '200px' }}>{booking.items?.map(i => i.serviceName).join(', ')}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '14px' }}><span style={{ color: 'var(--text-secondary)' }}>Total</span><span style={{ fontWeight: '700', color: 'var(--accent)' }}>₹{parseFloat(booking.totalAmount).toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}><span style={{ color: 'var(--text-secondary)' }}>Balance Due</span><span style={{ color: parseFloat(booking.balanceDue) > 0 ? 'var(--warning)' : 'var(--success)' }}>₹{parseFloat(booking.balanceDue).toFixed(2)}</span></div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => navigate('/my-bookings')}>My Bookings</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => navigate('/book')}>Book Again</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
