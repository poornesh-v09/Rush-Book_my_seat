import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [step, setStep] = useState(1); // 1=phone, 2=otp
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const { loginClient } = useAuth();
  const navigate = useNavigate();

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!phone.trim()) return toast.error('Enter your phone number');
    setLoading(true);
    try {
      const res = await authAPI.sendOtp({ phone, name });
      toast.success('OTP sent!');
      if (res.data.devOtp) setDevOtp(res.data.devOtp);
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send OTP');
    } finally { setLoading(false); }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp.trim()) return toast.error('Enter the OTP');
    setLoading(true);
    try {
      const res = await authAPI.verifyOtp({ phone, otp, name });
      loginClient(res.data.token, res.data.client);
      toast.success(`Welcome, ${res.data.client.name}! 💅`);
      navigate('/book');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', padding: '24px' }}>
      <div className="hero-gradient" style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }} />
      <div className="card" style={{ width: '100%', maxWidth: '420px', position: 'relative', zIndex: 1 }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ fontSize: '36px', marginBottom: '8px' }}>💈</div>
          <h1 style={{ fontSize: '24px', fontFamily: 'var(--font-display)', marginBottom: '8px' }}>Rush Parlour</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{step === 1 ? 'Enter your phone to get started' : `Enter OTP sent to ${phone}`}</p>
        </div>

        {step === 1 ? (
          <form onSubmit={handleSendOtp}>
            <div className="form-group">
              <label className="form-label">Your Name</label>
              <input className="form-input" type="text" placeholder="e.g. Priya Sharma" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number *</label>
              <input className="form-input" type="tel" placeholder="+91 98765 43210" value={phone} onChange={e => setPhone(e.target.value)} required />
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? <><span className="spinner" /> Sending...</> : 'Send OTP →'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp}>
            {devOtp && (
              <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: '20px', fontSize: '13px' }}>
                <strong style={{ color: 'var(--warning)' }}>Dev Mode OTP:</strong>
                <span style={{ fontFamily: 'monospace', fontSize: '20px', marginLeft: '12px', color: 'var(--accent)' }}>{devOtp}</span>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Enter OTP</label>
              <input className="form-input" type="text" placeholder="6-digit OTP" value={otp} onChange={e => setOtp(e.target.value)} maxLength={6} style={{ fontSize: '24px', letterSpacing: '8px', textAlign: 'center' }} required autoFocus />
            </div>
            <button className="btn btn-primary" style={{ width: '100%', marginBottom: '12px' }} disabled={loading}>
              {loading ? <><span className="spinner" /> Verifying...</> : 'Verify & Login →'}
            </button>
            <button type="button" className="btn btn-ghost" style={{ width: '100%' }} onClick={() => setStep(1)}>← Change Phone</button>
          </form>
        )}

        <div className="divider" />
        <p style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
          Are you an owner? <Link to="/admin/login" style={{ color: 'var(--accent)' }}>Admin Login →</Link>
        </p>
      </div>
    </div>
  );
}
