import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { slotAPI, staffAPI } from '../../utils/api';

export default function AdminCalendar() {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [slots, setSlots] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    staffAPI.getAll({ slug: 'rush-parlour' }).then(r => setStaff(r.data.staff || []));
  }, []);

  useEffect(() => {
    if (date) {
      setLoading(true);
      // We need parlourId - get from first staff
      const parlourId = staff[0]?.parlourId;
      if (!parlourId) { setLoading(false); return; }
      slotAPI.getAll({ parlourId, date, ...(selectedStaff && { staffId: selectedStaff }) })
        .then(r => setSlots(r.data.slots || []))
        .catch(() => setSlots([]))
        .finally(() => setLoading(false));
    }
  }, [date, selectedStaff, staff]);

  const statusColor = { AVAILABLE: 'var(--success)', BOOKED: 'var(--accent)', LOCKED: 'var(--warning)', BLOCKED: 'var(--error)', COMPLETED: 'var(--text-muted)' };
  const statusBg = { AVAILABLE: 'rgba(16,185,129,0.1)', BOOKED: 'rgba(192,132,252,0.1)', LOCKED: 'rgba(245,158,11,0.1)', BLOCKED: 'rgba(239,68,68,0.1)', COMPLETED: 'rgba(100,116,139,0.1)' };

  // Group by time
  const times = [...new Set(slots.map(s => s.startTime))].sort();

  return (
    <AdminLayout title="Booking Calendar">
      <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div>
          <label className="form-label">Date</label>
          <input className="form-input" type="date" value={date} onChange={e => setDate(e.target.value)} style={{ width: '200px' }} />
        </div>
        <div>
          <label className="form-label">Stylist</label>
          <select className="form-select" style={{ width: '200px' }} value={selectedStaff} onChange={e => setSelectedStaff(e.target.value)}>
            <option value="">All Stylists</option>
            {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {Object.entries(statusColor).map(([s, c]) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: c }} />
            <span style={{ color: 'var(--text-secondary)' }}>{s}</span>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="flex-center" style={{ height: '200px' }}><div className="spinner spinner-lg" /></div>
      ) : slots.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>📅</div>
          <p style={{ color: 'var(--text-muted)' }}>No slots found for this date. The backend must be running with seeded data.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {times.map(time => {
            const timeSlots = slots.filter(s => s.startTime === time);
            return (
              <div key={time} style={{ display: 'flex', gap: '8px', alignItems: 'stretch' }}>
                <div style={{ width: '70px', display: 'flex', alignItems: 'center', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', flexShrink: 0 }}>{time}</div>
                <div style={{ flex: 1, display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {timeSlots.map(slot => (
                    <div key={slot.id} style={{ padding: '10px 14px', borderRadius: 'var(--radius-md)', background: statusBg[slot.status], border: `1px solid ${statusColor[slot.status]}30`, minWidth: '160px', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '12px', fontWeight: '600', color: statusColor[slot.status] }}>{slot.status}</span>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{slot.staff?.name || '—'}</span>
                      </div>
                      {slot.booking && (
                        <div style={{ marginTop: '6px', fontSize: '12px' }}>
                          <div style={{ fontWeight: '600' }}>{slot.booking.client?.name}</div>
                          <div style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: '10px' }}>{slot.booking.bookingNumber}</div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
