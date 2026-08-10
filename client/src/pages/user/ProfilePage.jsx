import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import Header from '../../components/common/Header';

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await authAPI.updateProfile(form);
      updateUser(data.user);
      toast.success('Profile updated ✓');
      setIsEditing(false);
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm({ name: user?.name || '', phone: user?.phone || '', address: user?.address || '' });
    setIsEditing(false);
  };

  if (!user) return null;

  const initials = user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

  /* ── field row helper ── */
  const FieldRow = ({ label, type = 'text', field }) => (
    <div style={{ display: 'flex', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid #F3F4F6' }}>
      <label style={{ width: 130, fontSize: 13, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.04em', flexShrink: 0 }}>
        {label}
      </label>
      {isEditing ? (
        <input
          type={type}
          value={form[field]}
          onChange={(e) => setForm({ ...form, [field]: e.target.value })}
          style={{
            flex: 1, padding: '10px 14px', background: '#F9FAFB',
            border: '1.5px solid #E5E7EB', borderRadius: 8,
            fontSize: 15, color: '#111', outline: 'none', transition: '0.15s',
          }}
          onFocus={(e) => { e.target.style.borderColor = '#4F46E5'; e.target.style.background = '#fff'; }}
          onBlur={(e) => { e.target.style.borderColor = '#E5E7EB'; e.target.style.background = '#F9FAFB'; }}
        />
      ) : (
        <span style={{ flex: 1, fontSize: 15, color: '#1F2937', fontWeight: 500 }}>
          {form[field] || <span style={{ color: '#D1D5DB' }}>Not provided</span>}
        </span>
      )}
    </div>
  );

  return (
    <>
      <Header hideNav />
      <div style={{ background: '#F3F4F6', minHeight: '100vh', paddingTop: 80, paddingBottom: 60 }}>
        <div style={{ maxWidth: 700, margin: '0 auto', padding: '0 20px' }}>

          {/* ── Back button — hidden when editing ── */}
          {!isEditing && (
            <button
              type="button"
              onClick={() => navigate('/')}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: 'none', border: 'none', cursor: 'pointer',
                color: '#6B7280', fontSize: 14, fontWeight: 600,
                marginBottom: 20, padding: '6px 10px 6px 4px',
                borderRadius: 8, transition: '0.15s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = '#4F46E5'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = '#6B7280'; }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              Back
            </button>
          )}

          {/* ── Profile card ── */}
          <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', overflow: 'hidden' }}>

            {/* ── Colour banner + avatar ── */}
            <div style={{ height: 90, background: 'linear-gradient(135deg,#4F46E5 0%,#7C3AED 100%)', position: 'relative' }} />
            <div style={{ padding: '0 32px 32px', position: 'relative' }}>
              {/* Avatar */}
              <div style={{
                width: 88, height: 88, borderRadius: '50%',
                background: '#4F46E5', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 34, fontWeight: 800,
                border: '4px solid #fff',
                boxShadow: '0 4px 12px rgba(79,70,229,0.25)',
                position: 'relative', marginTop: -44,
              }}>
                {initials}
              </div>

              <div style={{ marginTop: 12, marginBottom: 28 }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#111827' }}>{user.name}</div>
                <div style={{ fontSize: 13, color: '#6B7280', marginTop: 2 }}>
                  {user.role === 'worker' ? 'Professional' : 'Customer'}
                </div>
              </div>

              {/* ── Email (always read-only) ── */}
              <div style={{ display: 'flex', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid #F3F4F6' }}>
                <label style={{ width: 130, fontSize: 13, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.04em', flexShrink: 0 }}>
                  Email
                </label>
                <span style={{ flex: 1, fontSize: 15, color: '#9CA3AF' }}>{user.email}</span>
              </div>

              <form onSubmit={handleSave}>
                <FieldRow label="Name" field="name" />
                <FieldRow label="Phone" type="tel" field="phone" />
                <FieldRow label="Address" field="address" />

                {/* ── Action buttons ── */}
                <div style={{ marginTop: 28, display: 'flex', gap: 12 }}>
                  {isEditing ? (
                    <>
                      <button
                        type="submit"
                        disabled={saving}
                        style={{
                          background: '#4F46E5', color: '#fff',
                          padding: '11px 36px', border: 'none', borderRadius: 10,
                          fontSize: 14, fontWeight: 700, cursor: 'pointer',
                          transition: '0.15s', opacity: saving ? 0.7 : 1,
                        }}
                      >
                        {saving ? 'Saving…' : 'Save Changes'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancel}
                        style={{
                          background: '#F3F4F6', color: '#374151',
                          padding: '11px 36px', border: 'none', borderRadius: 10,
                          fontSize: 14, fontWeight: 700, cursor: 'pointer',
                          transition: '0.15s',
                        }}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => { e.preventDefault(); setIsEditing(true); }}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 8,
                        background: '#F0F0FD', color: '#4F46E5',
                        padding: '11px 28px', border: '1.5px solid #C7D2FE',
                        borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: 'pointer',
                        transition: '0.15s',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#4F46E5'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#F0F0FD'; e.currentTarget.style.color = '#4F46E5'; }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                      Edit Profile
                    </button>
                  )}
                </div>
              </form>

            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProfilePage;
