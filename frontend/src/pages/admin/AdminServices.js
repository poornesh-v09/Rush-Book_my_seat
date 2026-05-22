import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { serviceAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const EMPTY = { name: '', description: '', category: 'Hair', durationMins: 60, price: '', gstPercent: 18 };

export default function AdminServices() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const fetchServices = () => {
    setLoading(true);
    serviceAPI.getAll({ slug: 'rush-parlour' })
      .then(r => setServices(r.data.services || []))
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchServices(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setModal(true); };
  const openEdit = (s) => { setEditing(s); setForm({ name: s.name, description: s.description || '', category: s.category, durationMins: s.durationMins, price: s.price, gstPercent: s.gstPercent }); setModal(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await serviceAPI.update(editing.id, form);
        toast.success('Service updated');
      } else {
        await serviceAPI.create(form);
        toast.success('Service created');
      }
      setModal(false);
      fetchServices();
    } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this service?')) return;
    try { await serviceAPI.delete(id); toast.success('Deactivated'); fetchServices(); }
    catch { toast.error('Failed'); }
  };

  const grouped = services.reduce((acc, s) => { acc[s.category] = [...(acc[s.category] || []), s]; return acc; }, {});

  return (
    <AdminLayout title="Services Management">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Service</button>
      </div>

      {loading ? <div className="flex-center" style={{ height: '200px' }}><div className="spinner spinner-lg" /></div> : (
        Object.entries(grouped).map(([cat, items]) => (
          <div key={cat} style={{ marginBottom: '28px' }}>
            <h3 style={{ fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)', marginBottom: '12px' }}>{cat}</h3>
            <div className="table-container">
              <table>
                <thead><tr><th>Name</th><th>Duration</th><th>Price</th><th>GST</th><th>Total</th><th>Actions</th></tr></thead>
                <tbody>
                  {items.map(s => (
                    <tr key={s.id}>
                      <td>
                        <div style={{ fontWeight: '500', fontSize: '14px' }}>{s.name}</div>
                        {s.description && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{s.description.substring(0, 60)}</div>}
                      </td>
                      <td style={{ fontSize: '13px' }}>{s.durationMins} min</td>
                      <td style={{ fontWeight: '600' }}>₹{parseFloat(s.price).toLocaleString('en-IN')}</td>
                      <td style={{ fontSize: '13px' }}>{s.gstPercent}%</td>
                      <td style={{ fontWeight: '700', color: 'var(--accent)' }}>₹{(parseFloat(s.price) * (1 + parseFloat(s.gstPercent) / 100)).toFixed(0)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(s)}>Edit</button>
                          <button className="btn btn-sm" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--error)', border: 'none' }} onClick={() => handleDelete(s.id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editing ? 'Edit Service' : 'Add Service'}</h3>
              <button className="modal-close" onClick={() => setModal(false)}>×</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-select" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                    {['Hair', 'Skin', 'Nail', 'Makeup'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="grid-3">
                <div className="form-group">
                  <label className="form-label">Duration (mins)</label>
                  <input className="form-input" type="number" value={form.durationMins} onChange={e => setForm(f => ({ ...f, durationMins: parseInt(e.target.value) }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Price (₹)</label>
                  <input className="form-input" type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">GST %</label>
                  <input className="form-input" type="number" value={form.gstPercent} onChange={e => setForm(f => ({ ...f, gstPercent: e.target.value }))} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? <><span className="spinner" /> Saving...</> : 'Save Service'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
