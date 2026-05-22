import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { staffAPI, serviceAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const EMPTY = { name: '', phone: '', email: '', role: 'STYLIST', bio: '', serviceIds: [] };

export default function AdminStaff() {
  const [staff, setStaff] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const fetchData = () => {
    setLoading(true);
    Promise.all([staffAPI.getAll({ slug: 'rush-parlour' }), serviceAPI.getAll({ slug: 'rush-parlour' })])
      .then(([s, sv]) => { setStaff(s.data.staff || []); setServices(sv.data.services || []); })
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setModal(true); };
  const openEdit = (s) => {
    setEditing(s);
    setForm({ name: s.name, phone: s.phone || '', email: s.email || '', role: s.role, bio: s.bio || '', serviceIds: s.services?.map(sv => sv.serviceId) || [] });
    setModal(true);
  };

  const toggleService = (id) => {
    setForm(f => ({ ...f, serviceIds: f.serviceIds.includes(id) ? f.serviceIds.filter(x => x !== id) : [...f.serviceIds, id] }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) { await staffAPI.update(editing.id, form); toast.success('Staff updated'); }
      else { await staffAPI.create(form); toast.success('Staff added'); }
      setModal(false); fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this staff member?')) return;
    try { await staffAPI.delete(id); toast.success('Deactivated'); fetchData(); }
    catch { toast.error('Failed'); }
  };

  return (
    <AdminLayout title="Staff Management">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Staff</button>
      </div>

      {loading ? <div className="flex-center" style={{ height: '200px' }}><div className="spinner spinner-lg" /></div> : (
        <div className="grid-2">
          {staff.map(s => (
            <div key={s.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '17px', marginBottom: '4px' }}>{s.name}</h3>
                  <span className="badge badge-purple">{s.role}</span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => openEdit(s)}>Edit</button>
                  <button className="btn btn-sm" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--error)', border: 'none' }} onClick={() => handleDelete(s.id)}>✕</button>
                </div>
              </div>
              {s.phone && <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>📞 {s.phone}</div>}
              {s.email && <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>✉️ {s.email}</div>}
              {s.bio && <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>{s.bio}</p>}
              {s.services?.length > 0 && (
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  {s.services.map(sv => <span key={sv.serviceId} className="badge badge-blue" style={{ fontSize: '10px' }}>{sv.service?.name}</span>)}
                </div>
              )}
            </div>
          ))}
          {staff.length === 0 && <div className="card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No staff yet</div>}
        </div>
      )}

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" style={{ maxWidth: '600px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editing ? 'Edit Staff' : 'Add Staff'}</h3>
              <button className="modal-close" onClick={() => setModal(false)}>×</button>
            </div>
            <form onSubmit={handleSave} style={{ maxHeight: '70vh', overflowY: 'auto' }}>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                    {['STYLIST', 'SENIOR', 'MANAGER'].map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Bio</label>
                <textarea className="form-input" rows={2} value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Services They Offer</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {services.map(sv => (
                    <button type="button" key={sv.id} onClick={() => toggleService(sv.id)}
                      style={{ padding: '4px 10px', borderRadius: '100px', fontSize: '12px', border: `1px solid ${form.serviceIds.includes(sv.id) ? 'var(--accent)' : 'var(--border)'}`, background: form.serviceIds.includes(sv.id) ? 'var(--accent-light)' : 'transparent', color: form.serviceIds.includes(sv.id) ? 'var(--accent)' : 'var(--text-secondary)', cursor: 'pointer' }}>
                      {sv.name}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? <><span className="spinner" /> Saving...</> : 'Save Staff'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
