import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { serviceAPI, staffAPI, slotAPI, bookingAPI } from '../utils/api';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';

const STEPS = ['Select Services', 'Choose Slot', 'Payment Mode', 'Confirm'];

export default function BookingPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [services, setServices] = useState([]);
  const [staff, setStaff] = useState([]);
  const [slots, setSlots] = useState([]);
  const [parlourId, setParlourId] = useState('');
  const [selectedServices, setSelectedServices] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [paymentMode, setPaymentMode] = useState('FULL');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);

  useEffect(() => {
    serviceAPI.getAll({ slug: 'rush-parlour' }).then(r => {
      setServices(r.data.services || []);
      if (r.data.services?.length) setParlourId(r.data.services[0].parlourId);
    });
    staffAPI.getAll({ slug: 'rush-parlour' }).then(r => setStaff(r.data.staff || []));
  }, []);

  useEffect(() => {
    if (selectedDate && parlourId) {
      setSlotsLoading(true);
      slotAPI.getAvailable({ parlourId, date: selectedDate, ...(selectedStaff && { staffId: selectedStaff }) })
        .then(r => setSlots(r.data.slots || []))
        .catch(() => setSlots([]))
        .finally(() => setSlotsLoading(false));
    }
  }, [selectedDate, selectedStaff, parlourId]);

  const toggleService = (s) => {
    setSelectedServices(prev => prev.find(x => x.id === s.id) ? prev.filter(x => x.id !== s.id) : [...prev, s]);
  };

  const totals = selectedServices.reduce((acc, s) => {
    const price = parseFloat(s.price);
    const gst = price * parseFloat(s.gstPercent) / 100;
    return { subtotal: acc.subtotal + price, gst: acc.gst + gst, total: acc.total + price + gst };
  }, { subtotal: 0, gst: 0, total: 0 });

  const amountToPay = paymentMode === 'FULL' ? totals.total : paymentMode === 'ADVANCE' ? totals.total * 0.3 : paymentMode === 'TOKEN' ? 200 : 0;

  const handleSubmit = async () => {
    if (!selectedSlot) return toast.error('Please select a time slot');
    if (!selectedServices.length) return toast.error('Select at least one service');
    setLoading(true);
    try {
      const res = await bookingAPI.create({ parlourId, slotId: selectedSlot.id, serviceIds: selectedServices.map(s => s.id), staffId: selectedStaff || undefined, paymentMode, notes });
      const { booking, requiresPayment, payment } = res.data;

      if (requiresPayment && window.Razorpay) {
        const options = {
          key: payment.keyId,
          amount: payment.amount,
          currency: payment.currency,
          order_id: payment.orderId,
          name: 'Rush Parlour',
          description: `Booking ${booking.bookingNumber}`,
          handler: async (response) => {
            try {
              await bookingAPI.create; // payment verify done below
              const { default: api } = await import('../utils/api');
              await api.post('/payments/verify', { razorpay_order_id: response.razorpay_order_id, razorpay_payment_id: response.razorpay_payment_id, razorpay_signature: response.razorpay_signature, bookingId: booking.id });
              toast.success('Payment successful! Booking confirmed 🎉');
              navigate('/my-bookings');
            } catch { toast.error('Payment verified but confirmation pending. Check My Bookings.'); navigate('/my-bookings'); }
          },
          modal: { ondismiss: () => toast('Payment cancelled. Slot will be released.') },
          theme: { color: '#c084fc' }
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        toast.success('Booking confirmed! See you soon 💅');
        navigate('/my-bookings');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    } finally { setLoading(false); }
  };

  const today = new Date().toISOString().split('T')[0];
  const maxDate = new Date(); maxDate.setDate(maxDate.getDate() + 30);

  return (
    <div>
      <Navbar />
      <div className="page">
        <div className="container" style={{ maxWidth: '800px', padding: '40px 24px' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginBottom: '8px' }}>Book Appointment</h1>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>Rush Parlour, Chennai</p>

          {/* Step indicator */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '36px', overflow: 'auto' }}>
            {STEPS.map((s, i) => (
              <div key={s} style={{ flex: 1, minWidth: '100px' }}>
                <div style={{ height: '4px', borderRadius: '2px', background: i <= step ? 'var(--accent)' : 'var(--border)', transition: 'all 0.3s', marginBottom: '6px' }} />
                <div style={{ fontSize: '11px', color: i === step ? 'var(--accent)' : 'var(--text-muted)', fontWeight: i === step ? '600' : '400' }}>{s}</div>
              </div>
            ))}
          </div>

          {/* Step 0: Services */}
          {step === 0 && (
            <div>
              <h3 style={{ marginBottom: '20px', fontSize: '17px' }}>Select Services</h3>
              {['Hair', 'Skin', 'Nail', 'Makeup'].map(cat => {
                const catServices = services.filter(s => s.category === cat);
                if (!catServices.length) return null;
                return (
                  <div key={cat} style={{ marginBottom: '28px' }}>
                    <h4 style={{ fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>{cat}</h4>
                    {catServices.map(s => {
                      const selected = selectedServices.find(x => x.id === s.id);
                      return (
                        <div key={s.id} onClick={() => toggleService(s)}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: selected ? 'var(--accent-light)' : 'var(--bg-card)', border: `1px solid ${selected ? 'var(--accent)' : 'var(--border-subtle)'}`, borderRadius: 'var(--radius-md)', marginBottom: '8px', cursor: 'pointer', transition: 'all 0.2s' }}>
                          <div>
                            <div style={{ fontWeight: '600', fontSize: '14px', marginBottom: '2px' }}>{s.name}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{s.durationMins} min • GST {s.gstPercent}%</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <span style={{ fontWeight: '700', color: 'var(--accent)' }}>₹{parseFloat(s.price).toLocaleString('en-IN')}</span>
                            <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: `2px solid ${selected ? 'var(--accent)' : 'var(--border)'}`, background: selected ? 'var(--accent)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              {selected && <span style={{ color: '#fff', fontSize: '12px' }}>✓</span>}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
              {selectedServices.length > 0 && (
                <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '16px', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '4px' }}><span style={{ color: 'var(--text-secondary)' }}>Subtotal</span><span>₹{totals.subtotal.toFixed(2)}</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px' }}><span style={{ color: 'var(--text-secondary)' }}>GST (18%)</span><span>₹{totals.gst.toFixed(2)}</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '700', fontSize: '16px' }}><span>Total</span><span style={{ color: 'var(--accent)' }}>₹{totals.total.toFixed(2)}</span></div>
                </div>
              )}
              <button className="btn btn-primary" style={{ width: '100%' }} disabled={!selectedServices.length} onClick={() => setStep(1)}>Next: Choose Slot →</button>
            </div>
          )}

          {/* Step 1: Slot */}
          {step === 1 && (
            <div>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label className="form-label">Select Date</label>
                  <input className="form-input" type="date" min={today} max={maxDate.toISOString().split('T')[0]} value={selectedDate} onChange={e => { setSelectedDate(e.target.value); setSelectedSlot(null); }} />
                </div>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label className="form-label">Preferred Stylist (optional)</label>
                  <select className="form-select" value={selectedStaff} onChange={e => setSelectedStaff(e.target.value)}>
                    <option value="">Any Stylist</option>
                    {staff.map(s => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
                  </select>
                </div>
              </div>

              {slotsLoading ? (
                <div className="flex-center" style={{ padding: '40px' }}><div className="spinner" /></div>
              ) : selectedDate ? (
                <div>
                  <h4 style={{ marginBottom: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>Available Slots on {selectedDate}</h4>
                  {slots.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No slots available for this date/stylist</div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px', marginBottom: '24px' }}>
                      {slots.map(slot => (
                        <button key={slot.id} onClick={() => setSelectedSlot(slot)}
                          style={{ padding: '12px', borderRadius: 'var(--radius-md)', border: `1px solid ${selectedSlot?.id === slot.id ? 'var(--accent)' : 'var(--border)'}`, background: selectedSlot?.id === slot.id ? 'var(--accent-light)' : 'var(--bg-card)', color: selectedSlot?.id === slot.id ? 'var(--accent)' : 'var(--text-primary)', fontSize: '14px', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s' }}>
                          {slot.startTime}
                          {slot.staff && <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>{slot.staff.name}</div>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Please select a date to see available slots</div>}

              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(0)}>← Back</button>
                <button className="btn btn-primary" style={{ flex: 2 }} disabled={!selectedSlot} onClick={() => setStep(2)}>Next: Payment Mode →</button>
              </div>
            </div>
          )}

          {/* Step 2: Payment Mode */}
          {step === 2 && (
            <div>
              <h3 style={{ marginBottom: '20px' }}>Payment Mode</h3>
              {[
                { value: 'FULL', label: 'Full Payment', desc: `Pay full amount now — ₹${totals.total.toFixed(2)}` },
                { value: 'ADVANCE', label: '30% Advance', desc: `Pay ₹${(totals.total * 0.3).toFixed(2)} now, rest at parlour` },
                { value: 'TOKEN', label: 'Token (₹200)', desc: 'Pay ₹200 token, rest at parlour' },
                { value: 'AT_STORE', label: 'Pay at Store', desc: 'No online payment, pay full at parlour' },
              ].map(m => (
                <div key={m.value} onClick={() => setPaymentMode(m.value)}
                  style={{ padding: '16px', background: paymentMode === m.value ? 'var(--accent-light)' : 'var(--bg-card)', border: `1px solid ${paymentMode === m.value ? 'var(--accent)' : 'var(--border-subtle)'}`, borderRadius: 'var(--radius-md)', marginBottom: '10px', cursor: 'pointer', transition: 'all 0.2s' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: '600', marginBottom: '2px' }}>{m.label}</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{m.desc}</div>
                    </div>
                    {paymentMode === m.value && <span style={{ color: 'var(--accent)', fontSize: '18px' }}>✓</span>}
                  </div>
                </div>
              ))}
              <div className="form-group" style={{ marginTop: '20px' }}>
                <label className="form-label">Special Notes (optional)</label>
                <textarea className="form-input" placeholder="Any special requests or allergies..." value={notes} onChange={e => setNotes(e.target.value)} rows={3} />
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(1)}>← Back</button>
                <button className="btn btn-primary" style={{ flex: 2 }} onClick={() => setStep(3)}>Review Booking →</button>
              </div>
            </div>
          )}

          {/* Step 3: Confirm */}
          {step === 3 && (
            <div>
              <h3 style={{ marginBottom: '20px' }}>Confirm Booking</h3>
              <div className="card" style={{ marginBottom: '16px' }}>
                <h4 style={{ marginBottom: '16px', color: 'var(--text-secondary)', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Booking Summary</h4>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px' }}><span style={{ color: 'var(--text-secondary)' }}>Date</span><span>{selectedDate}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px' }}><span style={{ color: 'var(--text-secondary)' }}>Time</span><span>{selectedSlot?.startTime}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px' }}><span style={{ color: 'var(--text-secondary)' }}>Stylist</span><span>{staff.find(s => s.id === selectedStaff)?.name || 'Any'}</span></div>
                <div className="divider" />
                {selectedServices.map(s => (
                  <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '4px' }}><span>{s.name}</span><span>₹{parseFloat(s.price).toFixed(2)}</span></div>
                ))}
                <div className="divider" />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '14px' }}><span style={{ color: 'var(--text-secondary)' }}>Subtotal</span><span>₹{totals.subtotal.toFixed(2)}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '14px' }}><span style={{ color: 'var(--text-secondary)' }}>GST</span><span>₹{totals.gst.toFixed(2)}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '700', fontSize: '18px' }}><span>Total</span><span style={{ color: 'var(--accent)' }}>₹{totals.total.toFixed(2)}</span></div>
                {paymentMode !== 'FULL' && <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontWeight: '600', color: 'var(--gold)' }}><span>Pay Now ({paymentMode})</span><span>₹{amountToPay.toFixed(2)}</span></div>}
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(2)}>← Back</button>
                <button className="btn btn-primary" style={{ flex: 2 }} disabled={loading} onClick={handleSubmit}>
                  {loading ? <><span className="spinner" /> Booking...</> : paymentMode === 'AT_STORE' ? 'Confirm Booking →' : `Pay ₹${amountToPay.toFixed(2)} & Book →`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
