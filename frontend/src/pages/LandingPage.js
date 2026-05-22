import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { serviceAPI } from '../utils/api';
import Navbar from '../components/Navbar';

const CATEGORIES = ['All', 'Hair', 'Skin', 'Nail', 'Makeup'];

export default function LandingPage() {
  const [services, setServices] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const navigate = useNavigate();

  useEffect(() => {
    serviceAPI.getAll({ slug: 'rush-parlour' })
      .then(r => setServices(r.data.services || []))
      .catch(() => {});
  }, []);

  const filtered = activeCategory === 'All' ? services : services.filter(s => s.category === activeCategory);

  return (
    <div>
      <Navbar />

      {/* Hero */}
      <section className="hero-gradient" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', padding: '80px 0 60px' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <div style={{ display: 'inline-block', padding: '6px 20px', background: 'rgba(192,132,252,0.1)', border: '1px solid rgba(192,132,252,0.3)', borderRadius: '100px', marginBottom: '24px' }}>
            <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--accent)' }}>💈 Premium Salon Experience</span>
          </div>
          <h1 className="display" style={{ marginBottom: '20px' }}>
            Look <span className="gradient-text">Good.</span><br />Feel <span className="gradient-text">Great.</span>
          </h1>
          <p className="subtitle" style={{ maxWidth: '560px', margin: '0 auto 40px', fontSize: '1.15rem' }}>
            Book your salon appointment at Rush Parlour — Chennai's favourite beauty destination. Professional stylists, premium services.
          </p>
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/book')}>
              ✨ Book Appointment
            </button>
            <button className="btn btn-secondary btn-lg" onClick={() => document.getElementById('services').scrollIntoView({ behavior: 'smooth' })}>
              View Services
            </button>
          </div>
          {/* Stats */}
          <div style={{ display: 'flex', gap: '40px', justifyContent: 'center', marginTop: '64px', flexWrap: 'wrap' }}>
            {[['500+', 'Happy Clients'], ['18+', 'Services'], ['4', 'Expert Stylists'], ['5★', 'Rating']].map(([val, label]) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--accent)' }}>{val}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="section" id="services">
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <h2 style={{ fontSize: '2.2rem', fontFamily: 'var(--font-display)', marginBottom: '12px' }}>Our Services</h2>
            <p className="subtitle">Curated treatments for every beauty need</p>
          </div>

          {/* Category filter */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '36px', flexWrap: 'wrap', justifyContent: 'center' }}>
            {CATEGORIES.map(cat => (
              <button key={cat}
                className={`btn btn-sm ${activeCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setActiveCategory(cat)}>
                {cat}
              </button>
            ))}
          </div>

          <div className="grid-3">
            {filtered.map(s => (
              <div key={s.id} className="card" style={{ cursor: 'pointer' }} onClick={() => navigate('/book')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <span className="badge badge-purple">{s.category}</span>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{s.durationMins} min</span>
                </div>
                <h3 style={{ fontSize: '17px', marginBottom: '8px' }}>{s.name}</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px', minHeight: '38px' }}>{s.description}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--accent)' }}>₹{parseFloat(s.price).toLocaleString('en-IN')}</span>
                  <button className="btn btn-primary btn-sm">Book Now</button>
                </div>
              </div>
            ))}
          </div>

          {filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>No services found. Make sure the backend is running.</div>
          )}
        </div>
      </section>

      {/* Why Us */}
      <section className="section" style={{ background: 'var(--bg-secondary)' }}>
        <div className="container">
          <h2 style={{ textAlign: 'center', fontSize: '2rem', fontFamily: 'var(--font-display)', marginBottom: '48px' }}>Why Rush Parlour?</h2>
          <div className="grid-4">
            {[
              { icon: '🏆', title: 'Expert Stylists', desc: 'Trained professionals with 5+ years of experience' },
              { icon: '💳', title: 'Easy Payments', desc: 'Pay online via UPI, card or pay at store' },
              { icon: '📱', title: 'Instant Booking', desc: 'Book your slot in under 2 minutes online' },
              { icon: '✉️', title: 'Confirmations', desc: 'Get SMS & email confirmation instantly' },
            ].map(f => (
              <div key={f.title} className="card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '36px', marginBottom: '16px' }}>{f.icon}</div>
                <h4 style={{ marginBottom: '8px' }}>{f.title}</h4>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section hero-gradient" style={{ textAlign: 'center' }}>
        <div className="container">
          <h2 style={{ fontSize: '2.5rem', fontFamily: 'var(--font-display)', marginBottom: '16px' }}>Ready to look your best?</h2>
          <p className="subtitle" style={{ marginBottom: '32px' }}>Join hundreds of happy clients who trust Rush Parlour</p>
          <button className="btn btn-primary btn-lg" onClick={() => navigate('/book')}>Book Your Appointment →</button>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', padding: '40px 0', textAlign: 'center' }}>
        <div className="container">
          <div style={{ fontSize: '22px', fontFamily: 'var(--font-display)', marginBottom: '8px', color: 'var(--accent)' }}>💈 Rush Parlour</div>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>42, Anna Salai, T. Nagar, Chennai – 600017</p>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>+91-9876543210 | hello@rushparlour.com</p>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '24px' }}>© {new Date().getFullYear()} Rush Parlour. All rights reserved. GST: 33AABCT1332L1ZU</p>
        </div>
      </footer>
    </div>
  );
}
