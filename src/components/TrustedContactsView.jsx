import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Phone, Mail, Trash2, Edit2, ShieldAlert, Check, X, ToggleLeft, ToggleRight } from 'lucide-react';
import { api } from '../services/api';

export default function TrustedContactsView({ contacts, onRefresh }) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    relationship: 'Family',
    phone: '',
    email: '',
    priority: 1
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const resetForm = () => {
    setFormData({
      name: '',
      relationship: 'Family',
      phone: '',
      email: '',
      priority: Math.min(5, contacts.length + 1)
    });
    setEditingContact(null);
    setIsAdding(false);
    setError('');
  };

  const handleStartEdit = (contact) => {
    setEditingContact(contact);
    setFormData({
      name: contact.name,
      relationship: contact.relationship,
      phone: contact.phone,
      email: contact.email,
      priority: contact.priority
    });
    setIsAdding(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (editingContact) {
        await api.updateContact(editingContact.id, formData);
      } else {
        await api.createContact(formData);
      }
      await onRefresh();
      resetForm();
    } catch (err) {
      setError(err.message || 'Failed to save contact');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to remove this emergency contact?')) return;
    try {
      await api.deleteContact(id);
      await onRefresh();
    } catch (err) {
      alert(err.message || 'Failed to delete contact');
    }
  };

  const handleToggle = async (id) => {
    try {
      await api.toggleContact(id);
      await onRefresh();
    } catch (err) {
      alert(err.message || 'Failed to toggle contact');
    }
  };

  const contactCount = contacts.length;
  const isMaxReached = contactCount >= 5;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '26px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Users size={28} color="var(--primary-blue)" />
            Trusted Emergency Contacts
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            Contacts notified immediately if you trigger SOS or miss a safety check-in.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '13px', background: 'var(--bg-card-subtle)', padding: '6px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
            {contactCount} / 5 Contacts
          </span>
          {!isAdding && !isMaxReached && (
            <button 
              onClick={() => { resetForm(); setIsAdding(true); }}
              className="btn btn-primary"
            >
              <UserPlus size={16} /> Add Contact
            </button>
          )}
        </div>
      </div>

      {/* Add / Edit Form */}
      {isAdding && (
        <div className="card" style={{ marginBottom: '24px', border: '1px solid var(--primary-blue)' }}>
          <div className="card-header">
            <h3 className="card-title">
              {editingContact ? 'Edit Emergency Contact' : 'Add New Emergency Contact'}
            </h3>
            <button onClick={resetForm} className="nav-link" style={{ padding: '4px' }}>
              <X size={18} />
            </button>
          </div>

          {error && (
            <div style={{ background: 'var(--danger-red-light)', border: '1px solid var(--danger-red)', padding: '10px', borderRadius: '6px', marginBottom: '14px', color: '#ff8a8a', fontSize: '13px' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. Mom, Alex Smith" 
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Relationship</label>
                <select 
                  className="form-select"
                  value={formData.relationship}
                  onChange={e => setFormData({ ...formData, relationship: e.target.value })}
                >
                  <option value="Family">Family / Parent</option>
                  <option value="Partner">Partner / Spouse</option>
                  <option value="Friend">Friend</option>
                  <option value="Roommate">Roommate</option>
                  <option value="Colleague">Colleague</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input 
                  type="tel" 
                  className="form-input" 
                  placeholder="e.g. +1-555-0199" 
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address (Alert Recipient)</label>
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder="e.g. contact@email.com" 
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Priority Order (1 = First)</label>
                <select 
                  className="form-select"
                  value={formData.priority}
                  onChange={e => setFormData({ ...formData, priority: Number(e.target.value) })}
                >
                  <option value={1}>1 (Highest Priority)</option>
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                  <option value={4}>4</option>
                  <option value={5}>5</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button type="button" onClick={resetForm} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Saving...' : (editingContact ? 'Update Contact' : 'Save Contact')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Contact Cards List */}
      {contacts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <Users size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>No Emergency Contacts Yet</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '400px', margin: '0 auto 20px' }}>
            Add at least one trusted person who will receive instant secure tracking links if you ever miss a check-in.
          </p>
          <button onClick={() => setIsAdding(true)} className="btn btn-primary">
            <UserPlus size={16} /> Add First Contact
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {contacts.map((contact) => (
            <div 
              key={contact.id}
              className="card"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                opacity: contact.active ? 1 : 0.6,
                borderLeft: `4px solid ${contact.active ? 'var(--safe-green)' : 'var(--text-muted)'}`
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: contact.active ? 'var(--safe-green-light)' : 'var(--bg-card-subtle)',
                  color: contact.active ? 'var(--safe-green)' : 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  fontSize: '15px'
                }}>
                  #{contact.priority}
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '17px', margin: 0 }}>{contact.name}</h3>
                    <span style={{ fontSize: '11px', background: 'var(--bg-card-subtle)', padding: '2px 8px', borderRadius: '4px', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                      {contact.relationship}
                    </span>
                    {!contact.active && (
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>(Disabled)</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '14px', marginTop: '4px', fontSize: '13px', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Phone size={13} /> {contact.phone}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Mail size={13} /> {contact.email}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button 
                  onClick={() => handleToggle(contact.id)}
                  className="nav-link"
                  title={contact.active ? 'Disable alerts to this contact' : 'Enable alerts'}
                  style={{ padding: '6px' }}
                >
                  {contact.active ? <ToggleRight size={22} color="var(--safe-green)" /> : <ToggleLeft size={22} color="var(--text-muted)" />}
                </button>
                <button 
                  onClick={() => handleStartEdit(contact)}
                  className="nav-link"
                  title="Edit contact"
                  style={{ padding: '6px' }}
                >
                  <Edit2 size={16} />
                </button>
                <button 
                  onClick={() => handleDelete(contact.id)}
                  className="nav-link"
                  title="Delete contact"
                  style={{ padding: '6px', color: 'var(--danger-red)' }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
